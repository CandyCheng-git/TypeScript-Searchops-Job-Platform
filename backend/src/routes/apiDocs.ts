import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response, Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

const router = Router();

const candidateSpecPaths = [
  path.resolve(process.cwd(), 'docs/openapi.yaml'),
  path.resolve(process.cwd(), '../docs/openapi.yaml'),
  path.resolve(process.cwd(), 'openapi.yaml'),
];

function findOpenApiSpecPath(): string {
  const specPath = candidateSpecPaths.find((candidatePath) =>
    existsSync(candidatePath),
  );

  if (!specPath) {
    throw new Error('OpenAPI spec not found. Expected docs/openapi.yaml.');
  }

  return specPath;
}

function readOpenApiYaml(): string {
  return readFileSync(findOpenApiSpecPath(), 'utf8');
}

function loadOpenApiDocument(): Record<string, unknown> {
  return YAML.parse(readOpenApiYaml()) as Record<string, unknown>;
}

router.get('/openapi.yaml', (_req: Request, res: Response) => {
  res.type('application/yaml').send(readOpenApiYaml());
});

router.use('/', swaggerUi.serve);
router.get('/', (req: Request, res: Response, next: NextFunction) => {
  const handler = swaggerUi.setup(loadOpenApiDocument(), {
    customSiteTitle: 'SearchOps API Docs',
  });

  handler(req, res, next);
});

export default router;
