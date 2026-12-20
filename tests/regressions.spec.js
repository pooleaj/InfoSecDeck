// Regression tests for bugs found in the Dec 2026 audit. Each guards a failure the
// page-render smoke tests could not see (they only check that a page shows without a throw).
const { test, expect } = require('@playwright/test');

async function load(page, url = '/') {
  const fatals = [];
  page.on('pageerror', (err) => fatals.push(err.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showPage === 'function', { timeout: 15_000 });
  return fatals;
}

test('every inline onclick calls a function that exists', async ({ page }) => {
  await load(page);
  const missing = await page.evaluate(() => {
    const SKIP = new Set(['if', 'for', 'while', 'function', 'return', 'switch', 'catch']);
    const out = new Set();
    document.querySelectorAll('[onclick]').forEach((el) => {
      const code = el.getAttribute('onclick');
      // identifiers followed by "(" that are not property calls (event.stopPropagation(), document.x())
      for (const m of code.matchAll(/(?<![.\w$'"])([A-Za-z_$][\w$]*)\s*\(/g)) {
        if (!SKIP.has(m[1]) && typeof window[m[1]] !== 'function') out.add(m[1]);
      }
    });
    return [...out];
  });
  expect(missing, `onclick handlers call undefined functions: ${missing.join(', ')}`).toEqual([]);
});

test('every showDomain() id in the markup exists in D', async ({ page }) => {
  await load(page);
  const bad = await page.evaluate(() => {
    const html = document.documentElement.outerHTML;
    const ids = new Set([...html.matchAll(/showDomain\(&?[#\w]*?['"]([a-z0-9_-]+)['"]\)/g)].map((m) => m[1]));
    return [...ids].filter((id) => !window.D[id]);
  });
  expect(bad, `showDomain() called with unknown domain ids: ${bad.join(', ')}`).toEqual([]);
});

test('every JT domainId has a domain page', async ({ page }) => {
  await load(page);
  const bad = await page.evaluate(() => [...new Set(Object.values(window.JT).map((j) => j.domainId))].filter((id) => !window.D[id]));
  expect(bad, `JT roles link to missing domains: ${bad.join(', ')}`).toEqual([]);
});

test('AI Security domain page renders', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => window.showDomain('aisec'));
  await expect(page.locator('#page-domain')).toBeVisible();
  await expect(page.locator('#domain-content h1')).toContainText('AI Security');
  expect(fatals).toEqual([]);
});

test('unknown domain id falls back to the Domains page', async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showDomain('does-not-exist'));
  await expect(page.locator('#page-domains')).toBeVisible();
});

test('shared page link opens that page', async ({ page }) => {
  await load(page, '/#salary');
  await expect(page.locator('#page-salary')).toBeVisible({ timeout: 5_000 });
});

test('shared domain link opens that domain', async ({ page }) => {
  await load(page, '/#domain-cloud');
  await expect(page.locator('#page-domain')).toBeVisible({ timeout: 5_000 });
  await expect(page.locator('#domain-content h1')).toContainText('Cloud');
});

test('unknown hash falls back to home', async ({ page }) => {
  await load(page, '/#not-a-page');
  await expect(page.locator('#page-home')).toBeVisible({ timeout: 5_000 });
});

test('navigating updates the URL and Back returns to the previous page', async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showPage('certs'));
  await page.evaluate(() => window.showPage('salary'));
  expect(page.url()).toContain('#salary');
  await page.goBack();
  await expect(page.locator('#page-certs')).toBeVisible({ timeout: 5_000 });
  expect(page.url()).toContain('#certs');
});

test('Back from a domain page returns to where you were', async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showPage('domains'));
  await page.evaluate(() => window.showDomain('soc'));
  expect(page.url()).toContain('#domain-soc');
  await page.goBack();
  await expect(page.locator('#page-domains')).toBeVisible({ timeout: 5_000 });
});

test('returning to Home does not throw', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => { window.showPage('certs'); window.showPage('home'); });
  await expect(page.locator('#page-home')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('calendar always shows upcoming or ongoing events', async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showPage('calendar'));
  await expect(page.locator('#cal-list .cal-event').first()).toBeVisible({ timeout: 5_000 });
  await expect(page.locator('#cal-list .cal-empty')).toHaveCount(0);
});

test('every cert in CERTS opens its detail panel without error', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => window.showPage('certs'));
  const bad = await page.evaluate(() => {
    const out = [];
    for (const id of Object.keys(window.CERTS)) {
      try {
        window.openCert(id);
        const name = document.querySelector('#cert-detail-inner .cd-name');
        if (!name || !name.textContent.trim()) out.push(id + ' (empty)');
      } catch (e) { out.push(id + ' (' + e.message + ')'); }
    }
    return out;
  });
  expect(bad, `certs that fail to render: ${bad.join(', ')}`).toEqual([]);
  expect(fatals).toEqual([]);
});

test('role cert lists only reference certs that exist', async ({ page }) => {
  await load(page);
  const bad = await page.evaluate(() => {
    const out = [];
    const src = window.RADAR_CERT_MAP;
    if (!src) return ["RADAR_CERT_MAP missing"];
    for (const [role, ids] of Object.entries(src)) ids.forEach((id) => { if (!window.CERTS[id]) out.push(role + ':' + id); });
    return out;
  });
  expect(bad).toEqual([]);
});

test('tools directory renders every tool with a link, including AI tools', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => window.showPage('tools'));
  const info = await page.evaluate(() => {
    window.renderTools('', 'All', '');
    const cards = document.querySelectorAll('#tools-grid .tool-card').length;
    const noUrl = window.TOOLS.filter((t) => !t.url).map((t) => t.name);
    const stale = window.TOOLS.filter((t) => /Prisma Cloud|Chronicle SIEM|Lacework/.test(t.name)).map((t) => t.name);
    return { cards, total: window.TOOLS.length, noUrl, stale, aiTools: window.TOOLS.filter((t) => t.cat === 'AI Security' || t.cat === 'AI SOC').length };
  });
  expect(info.cards).toBe(info.total);
  expect(info.stale).toEqual([]);
  expect(info.aiTools).toBeGreaterThanOrEqual(9);
  expect(fatals).toEqual([]);
});

test('glossary has AI terms, no duplicate terms, and an accurate footer count', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => window.showPage('glossary'));
  const info = await page.evaluate(() => {
    const names = window.GLOSSARY.map((g) => g.t.toLowerCase());
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    const footer = document.getElementById('glossary-footer').textContent;
    return { dupes, footer, n: names.length, hasAI: ['prompt injection', 'llm', 'agentic ai', 'nist ai rmf'].every((t) => names.includes(t)) };
  });
  expect(info.dupes).toEqual([]);
  expect(info.hasAI).toBe(true);
  expect(info.footer).toContain(`${Math.floor(info.n / 10) * 10}+ terms`);
  expect(fatals).toEqual([]);
});

test('domain pages show an AI section and the home stats cite BLS 2025', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => window.showDomain('soc'));
  await expect(page.locator('#domain-content')).toContainText('AI in This Role');
  await page.evaluate(() => window.showPage('home'));
  const home = await page.locator('#page-home').innerText();
  expect(home).toContain('$129,180');
  expect(home).not.toMatch(/4 million|9\.8 trillion/);
  expect(fatals).toEqual([]);
});

test('training catalog lists the new AI-era degree programs and renders', async ({ page }) => {
  const fatals = await load(page);
  const ids = await page.evaluate(() => window.TRAINING.map((p) => p.id));
  for (const id of ['csun-ms-aigov', 'purdue-online-ms', 'tamu-ms-cyber', 'usd-ms-cyber-eng']) expect(ids).toContain(id);
  await page.evaluate(() => window.showPage('training'));
  await expect(page.locator('#page-training')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('every cert badge in the page opens a cert that exists', async ({ page }) => {
  await load(page);
  const missing = await page.evaluate(() => {
    const ids = new Set();
    document.querySelectorAll('[onclick*="openCert("]').forEach((el) => {
      for (const m of el.getAttribute('onclick').matchAll(/openCert\('([^']+)'\)/g)) ids.add(m[1]);
    });
    return [...ids].filter((id) => !window.CERTS[id]);
  });
  expect(missing, `badges pointing at unknown certs: ${missing.join(', ')}`).toEqual([]);
});

test('nav highlights the right group for pages in the dropdowns', async ({ page }) => {
  await load(page);
  const expected = { mock: 'tools', news: 'intel', feedback: 'community', pricing: 'community', domains: 'learn', salary: 'career', certs: 'learn' };
  for (const [pg, group] of Object.entries(expected)) {
    const has = await page.evaluate((p) => { window.showPage(p); return [...document.querySelectorAll('.ncat.has-active')].map((e) => e.id); }, pg);
    expect(has, `page ${pg}`).toContain('ncat-' + group);
  }
});

test('modals: Escape closes, focus stays inside, focus returns to the opener', async ({ page }) => {
  const fatals = await load(page);
  const result = await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const btn = document.createElement('button');
    btn.id = 'a11y-opener'; btn.textContent = 'open'; document.body.appendChild(btn);
    btn.focus();
    openAuthModal('login');
    await wait(200);
    const m = document.getElementById('auth-modal');
    const out = { role: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), open: m.classList.contains('open'), focusInside: m.contains(document.activeElement) };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wait(200);
    out.closedByEscape = !m.classList.contains('open');
    out.focusReturned = document.activeElement === btn;
    return out;
  });
  expect(result).toEqual({ role: 'dialog', modal: 'true', open: true, focusInside: true, closedByEscape: true, focusReturned: true });
  expect(fatals).toEqual([]);
});

test('click-only cards are keyboard operable', async ({ page }) => {
  await load(page);
  await page.evaluate(() => showPage('blog'));
  const card = page.locator('.blog-card[onclick]').first();
  await expect(card).toHaveAttribute('tabindex', '0', { timeout: 5000 });
  await expect(card).toHaveAttribute('role', 'button');
});

test('cert ladder is rendered from data/ladder.js', async ({ page }) => {
  await load(page);
  const r = await page.evaluate(() => {
    const expected = ISD_DATA.ladder.rows.reduce((n, row) => n + row.cols.reduce((m, c) => m + c.filter((b) => b.id).length, 0), 0);
    const badges = [...document.querySelectorAll('.cdomain-col .cb')];
    const unresolved = badges.map((b) => b.getAttribute('data-cert-key')).filter((k) => !CERTS[k]);
    return { expected, rendered: badges.length, unresolved, cols: document.querySelectorAll('.cdomain-col').length };
  });
  expect(r.cols).toBe(50);
  expect(r.rendered).toBe(r.expected);
  expect(r.unresolved).toEqual([]);
});

test('home: guests see the four path doors and data-driven sections', async ({ page }) => {
  const fatals = await load(page);
  await expect(page.locator('.hp3-door')).toHaveCount(4);
  await expect(page.locator('#hp3-doors')).toBeVisible();
  const r = await page.evaluate(() => ({
    paths: document.querySelectorAll('.hp3-path').length,
    domains: Object.keys(ISD_DATA.domains).length,
    fresh: document.querySelectorAll('#hp3-fresh-stats .hp3-fs').length,
    lastChecked: /Last checked/.test(document.getElementById('hp3-fresh-stats').textContent),
  }));
  expect(r.paths).toBe(r.domains);
  expect(r.fresh).toBeGreaterThanOrEqual(4);
  expect(r.lastChecked).toBe(true);
  expect(fatals).toEqual([]);
});

test('home: doors route to real pages', async ({ page }) => {
  await load(page);
  await page.evaluate(() => heroDoor('practitioner'));
  await expect(page.locator('#page-certs')).toBeVisible();
  await page.evaluate(() => showPage('home'));
  await page.evaluate(() => heroDoor('student'));
  await expect(page.locator('#page-training')).toBeVisible();
});

test('home: a signed-in visitor gets a quick-start card instead of the doors', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => { window._currentUser = { id: 'test', email: 'test@example.com' }; _updateJoinCard(); });
  await expect(page.locator('#hp3-doors')).toBeHidden();
  await expect(page.locator('#hmv-next .hmv-next-t')).not.toBeEmpty();
  expect(fatals).toEqual([]);
});

test('home: a returning guest with quiz results sees their top match', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('isd_profile', JSON.stringify({ quizResults: [{ title: 'SOC Analyst', pct: 91 }] }));
    localStorage.setItem('isd_quiz_done', '1');
  });
  await load(page);
  await expect(page.locator('#hp3-welcome')).toBeVisible();
  await expect(page.locator('#hp3-welcome-t')).toContainText('SOC Analyst');
  await expect(page.locator('#hp3-doors')).toBeHidden();
});

test('icons: no mapped emoji reach the page, icons render from the sprite', async ({ page }) => {
  const fatals = await load(page);
  const leftovers = await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const emojis = Object.keys(ISD_DATA.icons.map);
    const bad = new Set();
    const views = [() => showPage('home'), () => showPage('certs'), () => showPage('training'), () => showPage('tools'), () => showPage('glossary'), () => showDomain('soc'), () => showDomain('aisec'), () => showPage('pricing')];
    for (const v of views) {
      v(); await wait(450);
      document.body.querySelectorAll('*').forEach((el) => {
        if (el.closest('script,style,svg')) return;
        el.childNodes.forEach((n) => { if (n.nodeType === 3) emojis.forEach((e) => { if (n.nodeValue.includes(e)) bad.add(e); }); });
      });
    }
    return { bad: [...bad], icons: document.querySelectorAll('svg.ic use').length, unresolved: [...document.querySelectorAll('svg.ic use')].filter((u) => !document.querySelector(u.getAttribute('href'))).length };
  });
  expect(leftovers.bad).toEqual([]);
  expect(leftovers.icons).toBeGreaterThan(50);
  expect(leftovers.unresolved).toBe(0);
  expect(fatals).toEqual([]);
});
