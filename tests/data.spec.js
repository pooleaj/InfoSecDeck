// Content integrity: data/*.js is the site's source of truth for certs, tools, glossary, etc.
// This runs the same validator the weekly research agent and CI use, and checks the page loads the data.
const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const path = require('path');

test('data/*.js passes tools/validate-data.js', () => {
  let out = '';
  try {
    out = execFileSync('node', [path.join(__dirname, '..', 'tools', 'validate-data.js')], { encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    throw new Error(String(e.stderr || e.stdout || e.message));
  }
  expect(out).toContain('data OK');
});

test('page exposes the data sets the app reads', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showPage === 'function');
  const sizes = await page.evaluate(() => ({
    certs: Object.keys(window.CERTS).length, domains: Object.keys(window.D).length, roles: Object.keys(window.JT).length,
    glossary: window.GLOSSARY.length, tools: window.TOOLS.length, events: window.EVENTS.length,
    training: window.TRAINING.length, sal: window.SAL_DATA.length, aliasOk: window.CERTS.cc === window.CERTS['isc2-cc'],
  }));
  expect(sizes.certs).toBeGreaterThan(100);
  expect(sizes.domains).toBe(9);
  expect(sizes.glossary).toBeGreaterThan(100);
  expect(sizes.tools).toBeGreaterThan(100);
  expect(sizes.aliasOk).toBe(true);
});
