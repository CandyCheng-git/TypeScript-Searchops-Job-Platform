import { expect, test } from '@playwright/test';

test('job seeker can browse jobs, open a detail page, and click the assigned apply CTA', async ({
  page,
}) => {
  await page.goto('/jobs');

  await expect(
    page.getByRole('heading', { name: 'Tech jobs in Australia' }),
  ).toBeVisible();

  const listings = page.getByRole('region', { name: 'Job listings' });
  await expect(listings).toBeVisible();

  const firstJobLink = listings.getByRole('link').first();
  const jobTitle = (await firstJobLink.innerText()).trim();

  await firstJobLink.click();

  await expect(page).toHaveURL(/\/jobs\/[^/]+$/);
  await expect(page.getByRole('heading', { name: jobTitle })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Role overview' }),
  ).toBeVisible();
  await expect(page.getByLabel('Job facts')).toBeVisible();

  const applyButton = page.getByRole('button', {
    name: /^(Apply now|Start your application)$/,
  });

  await expect(applyButton).toBeEnabled({ timeout: 10_000 });
  await applyButton.click();

  await expect(page.getByRole('status')).toHaveText(
    'Application flow placeholder saved for this demo.',
  );
});
