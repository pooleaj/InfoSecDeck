// Smoke tests: load every page route and assert it renders without a fatal JS error.
//
// We fail only on *uncaught exceptions* (pageerror), not on console.error — pages
// like news/jobs/roaster legitimately log failed Supabase/AI fetches when no user is
// signed in, and that noise is not a regression. A thrown exception, however, means a
// page is actually broken (the bug class that once hid every page after #page-interview).
const { test, expect } = require('@playwright/test');

// Routes driven by showPage(p). 'domain' (the detail template) is exercised via
// showDomain() separately since it needs an id.
const PAGES = [
  'home', 'ladder', 'domains', 'certs', 'certranks', 'training', 'games',
  'roaster', 'reviews', 'blog', 'salary', 'interview', 'homelab', 'glossary',
  'threats', 'news', 'jobs', 'about', 'pivot', 'quiz', 'tools', 'calendar',
  'resume', 'stories', 'profile', 'radar', 'mock', 'ats', 'pricing',
  'feedback', 'recruiters', 'auth', 'privacy', 'tos',
];

for (const p of PAGES) {
  test(`page "${p}" renders without a fatal error`, async ({ page }) => {
    const fatals = [];
    page.on('pageerror', (err) => fatals.push(err.message));

    // domcontentloaded, not 'load': a smoke test must not hang on third-party
    // CDNs/analytics (jsdelivr, unpkg, fonts, GA) that may be slow or blocked.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.showPage === 'function', { timeout: 15_000 });

    await page.evaluate((id) => window.showPage(id), p);

    await expect(page.locator(`#page-${p}`)).toBeVisible({ timeout: 5_000 });
    expect(fatals, `uncaught exceptions on #page-${p}:\n${fatals.join('\n')}`).toEqual([]);
  });
}

test('domain detail route renders', async ({ page }) => {
  const fatals = [];
  page.on('pageerror', (err) => fatals.push(err.message));

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showDomain === 'function', { timeout: 15_000 });
  await page.evaluate(() => window.showDomain('soc'));

  await expect(page.locator('#page-domain')).toBeVisible({ timeout: 5_000 });
  expect(fatals, `uncaught exceptions on #page-domain:\n${fatals.join('\n')}`).toEqual([]);
});
