export const prometheusContentType =
  'text/plain; version=0.0.4; charset=utf-8';

const httpDurationBucketsMs = [50, 100, 250, 500, 1000, 2000, 3000, 5000];

interface HttpMetricLabels extends Record<string, string> {
  method: string;
  route: string;
  statusCode: string;
}

interface SearchSimulationLabels extends Record<string, string> {
  route: string;
}

interface HistogramState<TLabels> {
  labels: TLabels;
  buckets: number[];
  count: number;
  sum: number;
}

const httpRequestsTotal = new Map<
  string,
  { labels: HttpMetricLabels; value: number }
>();
const httpErrorsTotal = new Map<
  string,
  { labels: HttpMetricLabels; value: number }
>();
const httpRequestDurationMs = new Map<
  string,
  HistogramState<HttpMetricLabels>
>();
const searchLatencySimulationTotal = new Map<
  string,
  { labels: SearchSimulationLabels; value: number }
>();

function keyForLabels(labels: Record<string, string>): string {
  return Object.keys(labels)
    .sort()
    .map((key) => `${key}:${labels[key]}`)
    .join('|');
}

function escapeLabelValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/"/g, '\\"');
}

function formatLabels(labels: Record<string, string>): string {
  const labelText = Object.entries(labels)
    .map(([key, value]) => `${key}="${escapeLabelValue(value)}"`)
    .join(',');

  return `{${labelText}}`;
}

function incrementCounter<TLabels extends Record<string, string>>(
  store: Map<string, { labels: TLabels; value: number }>,
  labels: TLabels,
): void {
  const key = keyForLabels(labels);
  const current = store.get(key);

  if (current) {
    current.value += 1;
    return;
  }

  store.set(key, { labels, value: 1 });
}

function observeHistogram<TLabels extends Record<string, string>>(
  store: Map<string, HistogramState<TLabels>>,
  labels: TLabels,
  value: number,
): void {
  const key = keyForLabels(labels);
  const current =
    store.get(key) ??
    ({
      labels,
      buckets: httpDurationBucketsMs.map(() => 0),
      count: 0,
      sum: 0,
    } satisfies HistogramState<TLabels>);

  httpDurationBucketsMs.forEach((bucket, index) => {
    if (value <= bucket) {
      current.buckets[index] += 1;
    }
  });

  current.count += 1;
  current.sum += value;
  store.set(key, current);
}

function sortedValues<T>(store: Map<string, T>): T[] {
  return [...store.entries()]
    .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
    .map(([, value]) => value);
}

export function recordHttpRequest(input: {
  method: string;
  route: string;
  statusCode: number;
  durationMs: number;
}): void {
  const labels = {
    method: input.method,
    route: input.route,
    statusCode: String(input.statusCode),
  };

  incrementCounter(httpRequestsTotal, labels);
  observeHistogram(httpRequestDurationMs, labels, input.durationMs);

  if (input.statusCode >= 400) {
    incrementCounter(httpErrorsTotal, labels);
  }
}

export function incrementSearchLatencySimulation(route: string): void {
  incrementCounter(searchLatencySimulationTotal, { route });
}

export function resetMetrics(): void {
  httpRequestsTotal.clear();
  httpErrorsTotal.clear();
  httpRequestDurationMs.clear();
  searchLatencySimulationTotal.clear();
}

export function renderMetrics(): string {
  const lines: string[] = [
    '# HELP http_requests_total Total HTTP requests.',
    '# TYPE http_requests_total counter',
  ];

  for (const metric of sortedValues(httpRequestsTotal)) {
    lines.push(
      `http_requests_total${formatLabels(metric.labels)} ${metric.value}`,
    );
  }

  lines.push(
    '# HELP http_errors_total Total HTTP responses with 4xx or 5xx status codes.',
    '# TYPE http_errors_total counter',
  );

  for (const metric of sortedValues(httpErrorsTotal)) {
    lines.push(`http_errors_total${formatLabels(metric.labels)} ${metric.value}`);
  }

  lines.push(
    '# HELP http_request_duration_ms HTTP request duration in milliseconds.',
    '# TYPE http_request_duration_ms histogram',
  );

  for (const metric of sortedValues(httpRequestDurationMs)) {
    httpDurationBucketsMs.forEach((bucket, index) => {
      lines.push(
        `http_request_duration_ms_bucket${formatLabels({
          ...metric.labels,
          le: String(bucket),
        })} ${metric.buckets[index]}`,
      );
    });
    lines.push(
      `http_request_duration_ms_bucket${formatLabels({
        ...metric.labels,
        le: '+Inf',
      })} ${metric.count}`,
    );
    lines.push(
      `http_request_duration_ms_sum${formatLabels(metric.labels)} ${metric.sum.toFixed(
        3,
      )}`,
    );
    lines.push(
      `http_request_duration_ms_count${formatLabels(metric.labels)} ${
        metric.count
      }`,
    );
  }

  lines.push(
    '# HELP search_latency_simulation_total Total triggered local search latency simulations.',
    '# TYPE search_latency_simulation_total counter',
  );

  for (const metric of sortedValues(searchLatencySimulationTotal)) {
    lines.push(
      `search_latency_simulation_total${formatLabels(metric.labels)} ${
        metric.value
      }`,
    );
  }

  return `${lines.join('\n')}\n`;
}
