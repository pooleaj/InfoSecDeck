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
  expect(new URL(page.url()).pathname).toBe('/salary');
  await page.goBack();
  await expect(page.locator('#page-certs')).toBeVisible({ timeout: 5_000 });
  expect(new URL(page.url()).pathname).toBe('/certifications');
});

test('Back from a domain page returns to where you were', async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.showPage('domains'));
  await page.evaluate(() => window.showDomain('soc'));
  expect(new URL(page.url()).pathname).toBe('/domains/soc');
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

// ── Cipher (AI career guide): UI flow with the edge function mocked ──────────────────────────────────────
function cipherMock(page, opts = {}) {
  const calls = [];
  const result = {
    summary: 'You work help desk and like digging through logs.', confidence: 'high',
    top_paths: [
      { domain_id: 'soc', domain_name: 'Security Operations (SOC)', role_title: 'SOC Analyst (Tier 1)', strength: 'strong', why: ['You like logs'], watch_outs: ['Shift work'], first_roles: ['SOC Analyst'] },
      { domain_id: 'forensics', domain_name: 'Digital Forensics & Threat Intelligence', role_title: 'Threat Intel Analyst', strength: 'good', why: ['You like puzzles'], watch_outs: [], first_roles: [] },
    ],
    starter_cert: { id: 'sec-plus', name: 'CompTIA Security+', reason: 'It is the common first cert.' },
    plan: [{ when: 'Weeks 1-4', focus: 'Foundations', actions: ['Study networking'] }, { when: 'Weeks 5-8', focus: 'Lab', actions: ['Build a SIEM lab'] }, { when: 'Weeks 9-12', focus: 'Apply', actions: ['Apply to roles'] }],
    reality_check: ['Six hours a week is slow but workable.'], open_questions: [],
    profile_suggestions: { current_role: 'Help desk technician', target_role: 'SOC Analyst (Tier 1)', experience: '2', bio: 'Help desk tech moving toward SOC work.' },
  };
  let turns = 0;
  return page.route('**/functions/v1/career-advisor', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}'); calls.push(body.action);
    const reply = (obj, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(obj) });
    if (body.action === 'status') return reply({ usage: { used: 0, limit: 1, remaining: 1, plan: 'free' }, active: null, latest: opts.latest || null, profile_hint: opts.hint || null });
    if (body.action === 'start') return reply({ session: { id: 's1', part: 1, user_turns: 0, can_finish: false, messages: [{ role: 'assistant', content: 'Hi, I am Cipher.' }] }, usage: { used: 1, limit: 1, remaining: 0, plan: 'free' } });
    if (body.action === 'message') { turns++; return reply({ reply: 'Reply ' + turns, part: Math.min(4, turns), complete: turns >= 2, user_turns: turns, can_finish: turns >= 1 }); }
    if (body.action === 'finish') return reply({ result, session_id: 's1' });
    return reply({ error: 'unknown_action' }, 400);
  }).then(() => calls);
}
async function fakeSignIn(page) {
  await page.evaluate(() => { window._supabaseSession = { access_token: 'test' }; window._currentUser = { id: 'u', email: 'u@example.com' }; });
}

test('cipher: a guest is asked to create an account, not sent into the conversation', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => showPage('cipher'));
  await expect(page.locator('#cx-start')).toContainText('free account');
  await page.evaluate(() => cxStart());
  await expect(page.locator('#auth-modal.open')).toHaveCount(1);
  expect(fatals).toEqual([]);
});

test('cipher: conversation runs to a plan', async ({ page }) => {
  const fatals = await load(page);
  await cipherMock(page);
  await fakeSignIn(page);
  await page.evaluate(() => showPage('cipher'));
  await expect(page.locator('#cx-usage')).toContainText('1 of 1');
  await page.click('#cx-start');
  await expect(page.locator('.cx-msg--bot')).toHaveCount(1);
  await page.fill('#cx-input', 'I work help desk.');
  await page.click('#cx-send');
  await expect(page.locator('.cx-msg--bot')).toHaveCount(2);
  await expect(page.locator('#cx-finish-early')).toBeVisible();
  await page.fill('#cx-input', 'I like logs.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#cx-result')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.cx-path')).toHaveCount(2);
  await expect(page.locator('.cx-path-n').first()).toContainText('Security Operations');
  await expect(page.locator('.cx-phase')).toHaveCount(3);
  // actions work
  await page.locator('.cx-btn', { hasText: 'Set as my target role' }).first().click();
  expect(await page.evaluate(() => loadProfile().targetRole)).toBe('SOC Analyst (Tier 1)');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('isd_cipher')).top[0].id)).toBe('soc');
  // the other career tools pick up from the result
  const next = page.locator('#cx-result .cx-btn', { hasText: /^(Check my readiness|Plan a switch|Build my career roadmap)/ });
  await expect(next).toHaveCount(3);
  await next.first().click();
  await expect(page.locator('#page-radar')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('cipher: the "not sure yet" door offers both the quiz and Cipher', async ({ page }) => {
  await load(page);
  await page.evaluate(() => heroDoor('unsure'));
  await expect(page.locator('#path-chooser-modal.open')).toHaveCount(1);
  await expect(page.locator('.cx-choice')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#path-chooser-modal.open')).toHaveCount(0);
  await page.evaluate(() => heroDoor('unsure'));
  await page.locator('.cx-choice--rec').click();
  await expect(page.locator('#page-cipher')).toBeVisible();
});

test('cipher: the chat fills the screen and bubbles stack up from the composer', async ({ page }) => {
  const fatals = await load(page);
  await cipherMock(page, { hint: { current_role: 'IAM Engineer', experience_label: '3 to 6 years', target_role: '' } });
  await fakeSignIn(page);
  await page.evaluate(() => showPage('cipher'));
  await expect(page.locator('#cx-known')).toContainText('IAM Engineer');
  await page.click('#cx-start');
  await expect(page.locator('.cx-msg--bot')).toHaveCount(1);
  const m = await page.evaluate(() => {
    const log = document.getElementById('cx-log').getBoundingClientRect();
    const msg = document.querySelector('.cx-msg').getBoundingClientRect();
    const comp = document.querySelector('.cx-composer').getBoundingClientRect();
    return { gapToBottom: log.bottom - msg.bottom, msgTop: msg.top - log.top, logH: log.height, compBottom: comp.bottom, vh: window.innerHeight };
  });
  expect(m.gapToBottom).toBeLessThan(30);        // the first message sits at the bottom of the log, not the top
  expect(m.msgTop).toBeGreaterThan(m.logH / 3);  // with empty space above it
  expect(m.compBottom).toBeLessThanOrEqual(m.vh); // the composer is on screen without scrolling the page
  expect(fatals).toEqual([]);
});

test('cipher: the cookie banner never covers the composer, and the space is released on dismiss', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 }); // short enough that the panel's min-height reaches the banner
  const fatals = await load(page); // a fresh context has no consent choice, so the banner is up
  await cipherMock(page, {});
  await fakeSignIn(page);
  await expect(page.locator('#cookie-banner')).toBeVisible();
  await page.evaluate(() => showPage('cipher'));
  await page.click('#cx-start');
  await expect(page.locator('.cx-msg--bot')).toHaveCount(1);
  const gap = () => page.evaluate(() => {
    const comp = document.querySelector('.cx-composer').getBoundingClientRect();
    const ban = document.getElementById('cookie-banner').getBoundingClientRect();
    return { compBottom: comp.bottom, bannerTop: ban.top, vh: window.innerHeight };
  });
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  const open = await gap();
  expect(open.compBottom).toBeLessThanOrEqual(open.bannerTop);
  await page.click('.cookie-btn-decline');
  await expect(page.locator('#cookie-banner')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--cookie-h'))).toBe('0px');
  expect(fatals).toEqual([]);
});

test('cipher: the plan can prefill the profile, and nothing is saved until the member saves', async ({ page }) => {
  const fatals = await load(page);
  await cipherMock(page, { latest: null });
  await fakeSignIn(page);
  await page.evaluate(() => { window._syncFromDB = function () {}; window.syncProfileToDB = function () {}; window.syncCertProgressToDB = function () {}; localStorage.removeItem('isd_profile'); localStorage.removeItem('isd_cert_prog'); });
  await page.evaluate(() => showPage('cipher'));
  await page.click('#cx-start');
  await page.fill('#cx-input', 'a'); await page.click('#cx-send');
  await page.fill('#cx-input', 'b'); await page.click('#cx-send');
  await expect(page.locator('#cx-result')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.cx-save')).toContainText('Target role');
  await expect(page.locator('.cx-save')).toContainText('Cert tracker');
  await page.evaluate(() => { document.getElementById('profile-auth-content').style.display = 'block'; });
  await page.locator('.cx-save .cx-btn--pri').click();
  await expect(page.locator('#page-profile')).toBeVisible();
  await expect(page.locator('#pf-target-role')).toHaveValue('SOC Analyst (Tier 1)');
  await expect(page.locator('#pf-current-role')).toHaveValue('Help desk technician');
  await expect(page.locator('#pf-exp')).toHaveValue('2');
  await expect(page.locator('#cx-prefill-banner')).toBeVisible();
  // not saved yet
  expect(await page.evaluate(() => loadProfile().targetRole || '')).toBe('');
  // discard restores the stored (empty) values
  await page.locator('#cx-prefill-banner .cx-btn').click();
  await expect(page.locator('#pf-target-role')).toHaveValue('');
  // do it again and save
  await page.evaluate(() => showPage('cipher'));
  await page.evaluate(() => cxShowLast());
  await page.locator('.cx-save .cx-btn--pri').click();
  await expect(page.locator('#pf-target-role')).toHaveValue('SOC Analyst (Tier 1)');
  await page.fill('#pf-username', 'cipher_tester');
  await page.locator('.pf-save-btn').click();
  expect(await page.evaluate(() => loadProfile().targetRole)).toBe('SOC Analyst (Tier 1)');
  expect(await page.evaluate(() => getCertProgress()['sec-plus'])).toBe('planned');
  await expect(page.locator('#cx-prefill-banner')).toHaveCount(0);
  expect(fatals).toEqual([]);
});

test('cert rankings: public, one row per cert, paginated, all four tabs rank', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => showPage('certranks'));
  // no sign-in needed
  await expect(page.locator('#cr-content')).toBeVisible();
  await expect(page.locator('.cr-card')).toHaveCount(25);
  await page.locator('.cr-more').click();
  await expect(page.locator('.cr-card')).toHaveCount(50);
  for (const tab of ['demand', 'salary', 'value', 'beginner']) {
    const names = await page.evaluate((t) => _rankCerts(t, 'all', 'all').map((r) => r.cert.name), tab);
    expect(names.length, `${tab} ranks some certs`).toBeGreaterThan(20);
    expect(new Set(names).size, `${tab} lists each cert once (aliases skipped)`).toBe(names.length);
    expect(names.some((n) => /legacy name/i.test(n)), `${tab} skips retired certs`).toBe(false);
  }
  // metrics must be visible on a phone-width card
  await page.setViewportSize({ width: 390, height: 800 });
  await page.locator('.cr-tab', { hasText: 'Best Value' }).click();
  await expect(page.locator('.cr-card').first().locator('.cr-metric-primary')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('glossary: A-Z jump bar scrolls to a letter and search hides it', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => showPage('glossary'));
  await expect(page.locator('.gl-az-btn').first()).toBeVisible();
  expect(await page.locator('#glossary-list > div[id^="gl-"]').count()).toBeGreaterThan(15);
  await page.evaluate(() => glJump('S'));
  await expect(page.locator('#gl-S')).toBeVisible();
  const titles = await page.evaluate(() => GLOSSARY.map((g) => g.t.toLowerCase()));
  expect(new Set(titles).size).toBe(titles.length);
  await page.fill('#glossary-search', 'kerberos');
  await expect(page.locator('.gl-az-btn')).toHaveCount(0);
  expect(fatals).toEqual([]);
});

test('tools: every card links out, links open with noopener', async ({ page }) => {
  const fatals = await load(page);
  const res = await page.evaluate(() => ({
    noUrl: TOOLS.filter((t) => !/^https:\/\//.test(t.url || '')).map((t) => t.name),
    total: TOOLS.length,
  }));
  expect(res.noUrl, `tools without an https url: ${res.noUrl.join(', ')}`).toEqual([]);
  expect(res.total).toBeGreaterThan(130);
  await page.evaluate(() => showPage('tools'));
  expect(await page.locator('#tools-grid .tool-card').count()).toBe(res.total);
  expect(await page.locator('#tools-grid .tool-card[onclick*="noopener"]').count()).toBe(res.total);
  expect(fatals).toEqual([]);
});

test('calendar: multi-day events stay listed through their last day and show a range', async ({ page }) => {
  // Mid-conference: after RSAC's start date (Apr 5 2027) but before its end (Apr 8).
  await page.clock.setFixedTime(new Date('2027-04-06T20:00:00'));
  const fatals = await load(page);
  await page.evaluate(() => showPage('calendar'));
  const rsac = page.locator('.cal-event', { hasText: 'RSA Conference 2027' });
  await expect(rsac).toHaveCount(1);
  await expect(rsac.locator('.ce-date')).toHaveText('Apr 5–8');
  await expect(rsac.locator('.ce-live-tag')).toBeVisible();
  // The day after it ends it's gone.
  await page.clock.setFixedTime(new Date('2027-04-09T09:00:00'));
  await page.evaluate(() => renderCalendar('all', false));
  await expect(page.locator('.cal-event', { hasText: 'RSA Conference 2027' })).toHaveCount(0);
  expect(fatals).toEqual([]);
});

test('calendar: event date fields are well formed', async ({ page }) => {
  await load(page);
  const bad = await page.evaluate(() => EVENTS.filter((e) => e.date && (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || (e.end && e.end < e.date))).map((e) => e.name));
  expect(bad).toEqual([]);
});

test('training: cards show cost, length and tags, and no retired program is listed', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => showPage('training'));
  const n = await page.locator('.tcard').count();
  expect(n).toBeGreaterThan(30);
  expect(await page.locator('.tcard .tcard-facts').count()).toBe(n);
  await page.locator('.tcard').first().click();
  await expect(page.locator('.tcard').first().locator('.tcard-facts')).toContainText('Cost');
  await expect(page.locator('.tcard').first().locator('.tcard-tag').first()).toBeVisible();
  const text = await page.locator('#training-list').innerText();
  expect(text).not.toMatch(/Cyber Aces \/ Foundations/); // retired June 2023
  expect(fatals).toEqual([]);
});

test('home lab guide: commands avoid known-stale or conflicting setups', async ({ page }) => {
  const fatals = await load(page);
  const all = await page.evaluate(() => JSON.stringify(HOMELAB_LABS));
  // abandoned/outdated setups the Dec 2026 refresh removed
  for (const stale of ['vulnerables/web-dvwa', 'testmynids.us', 'wazuh/4.7', 'packages.wazuh.com/4.7', 'cis_1.4_aws', 'wrong_permissions', 'pip3 install bloodhound', 'Ubuntu 22.04']) {
    expect(all, `still mentions ${stale}`).not.toContain(stale);
  }
  // Burp listens on 8080; no lab may publish a container on that host port
  expect(all).not.toMatch(/-p 8080:8080/);
  await page.evaluate(() => showHomelabDetail('lab-cloud'));
  await expect(page.locator('.hld-step').first()).toContainText('Free plan');
  expect(fatals).toEqual([]);
});

test('salary calculator: base comes from the salary table, cert bonuses are capped', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => { showPage('salary'); toggleSalTool('calc'); });
  const out = await page.evaluate(() => {
    const rows = ISD_DATA.calcRoleRows;
    const bad = [];
    Object.keys(JT).forEach((k) => {
      const b = _calcBase(k);
      if (!(b.min > 0 && b.min <= b.mid && b.mid <= b.max)) bad.push(k);
      const t = rows[k];
      if (t) { const r = SAL_DATA.find((x) => x.title === t); if (r.min !== b.min || r.max !== b.max) bad.push(k + ' drifted from table'); }
    });
    return { bad, soc: _calcBase('soc'), stackOne: _stackCertBonus([0.15]), stackMany: _stackCertBonus([0.15, 0.15, 0.14, 0.12, 0.12, 0.1, 0.1]) };
  });
  expect(out.bad).toEqual([]);
  expect(out.soc).toMatchObject({ min: 80000, max: 120000 }); // SOC Analyst II row
  expect(out.stackOne.total).toBeCloseTo(0.15);
  expect(out.stackMany.total).toBeLessThanOrEqual(0.25 + 1e-9);
  expect(out.stackMany.capped).toBe(true);
  // ticking every cert in the UI still stays within the cap (and each extra cert counts for less)
  await page.selectOption('#sc-role', 'soc');
  const base = await page.evaluate(() => { calcSalary(); return document.querySelector('#sc-result .sc-range-labels').innerText; });
  await page.evaluate(() => document.querySelectorAll('#sc-cert-bonuses input').forEach((cb) => { cb.checked = true; }));
  await page.evaluate(() => calcSalary());
  const text = await page.locator('#sc-result .sc-tip').innerText();
  const pct = Number((text.match(/Cert bonus: \+(\d+)%/) || [])[1]);
  expect(pct).toBeGreaterThan(0);
  expect(pct).toBeLessThanOrEqual(25);
  expect(base).toMatch(/\$/);
  expect(fatals).toEqual([]);
});

test('a11y and seo: every page has a heading, a main landmark and its own tab title', async ({ page }) => {
  const fatals = await load(page);
  // on a fresh load the skip link is the first Tab stop
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.className)).toBe('skip-link');
  const res = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('.page')].map((p) => p.id.replace('page-', ''));
    const out = { noMain: [], noH1: [], titles: {}, ids };
    ids.forEach((id) => {
      if (id === 'domain') showDomain('soc');
      else if (id === 'homelab-detail') showHomelabDetail(Object.keys(HOMELAB_LABS)[0]);
      else showPage(id);
      const pg = document.getElementById('page-' + id);
      if (pg.getAttribute('role') !== 'main') out.noMain.push(id);
      if (!pg.querySelector('h1, [role="heading"][aria-level="1"]')) out.noH1.push(id);
      (out.titles[document.title] = out.titles[document.title] || []).push(id);
    });
    return out;
  });
  expect(res.ids.length).toBeGreaterThan(30);
  expect(res.noMain, 'pages without role=main').toEqual([]);
  expect(res.noH1, 'pages without an h1').toEqual([]);
  const dup = Object.entries(res.titles).filter(([, v]) => v.length > 1);
  expect(dup, 'pages sharing a tab title').toEqual([]);
  // skipToMain moves focus into the current page
  await page.evaluate(() => showPage('glossary'));
  await page.evaluate(() => skipToMain());
  expect(await page.evaluate(() => document.activeElement.id)).toBe('page-glossary');
  // the tab title follows the page
  await page.evaluate(() => showPage('salary'));
  expect(await page.title()).toBe('Cybersecurity Salary Guide and Calculator \u2014 InfoSecDeck');
  expect(fatals).toEqual([]);
});

test('retired pages: old ids and links land on a live page', async ({ page }) => {
  const fatals = await load(page);
  for (const [old, dest] of [['reviews', 'feedback'], ['stories', 'blog']]) {
    await page.evaluate((id) => showPage(id), old);
    await expect(page.locator('#page-' + dest)).toBeVisible();
    expect(await page.locator('#page-' + old).count()).toBe(0);
  }
  await page.evaluate(() => showPage('quiz'));
  await expect(page.locator('#page-home')).toBeVisible();
  // an old shared link still resolves
  await page.evaluate(() => { history.replaceState({}, '', '#reviews'); _routeFromHash(); });
  await expect(page.locator('#page-feedback')).toBeVisible();
  // the top nav no longer carries the retired pages or the recruiters link
  expect(await page.locator("nav [onclick*=\"'reviews'\"], nav [onclick*=\"'stories'\"], nav .nav-recruiters-link").count()).toBe(0);
  expect(fatals).toEqual([]);
});

test('hubs: related pages share a tab strip and one nav entry', async ({ page }) => {
  const fatals = await load(page);
  for (const [start, labels] of [
    ['roaster', ['Resume Roaster', 'ATS Job Match', 'Templates']],
    ['interview', ['Interview Prep', 'AI Mock Interview']],
    ['certs', ['Roadmap', 'Rankings']],
  ]) {
    await page.evaluate((id) => showPage(id), start);
    const tabs = page.locator(`#page-${start} > .hub-tabs .hub-tab`);
    expect((await tabs.allTextContents()).map((t) => t.replace(/\s*Pro$/, '').trim())).toEqual(labels);
    await expect(page.locator(`#page-${start} > .hub-tabs .hub-tab.active`)).toHaveCount(1);
    // every tab reaches its page, and the strip follows
    for (let i = 0; i < labels.length; i++) {
      await page.locator(`#page-${await page.evaluate(() => _isdPage)} > .hub-tabs .hub-tab`).nth(i).click();
      await expect(page.locator('.page.active > .hub-tabs .hub-tab.active')).toContainText(labels[i], { ignoreCase: true });
    }
  }
  // a page outside any hub has no strip
  await page.evaluate(() => showPage('glossary'));
  await expect(page.locator('.hub-tabs:visible')).toHaveCount(0);
  // the nav carries one entry per hub, and Radar sits in the Career menu
  const nav = await page.evaluate(() => ({
    resume: document.querySelectorAll("nav .ndi[onclick*=\"'roaster'\"], nav .ndi[onclick*=\"'ats'\"], nav .ndi[onclick*=\"'resume'\"]").length,
    interview: document.querySelectorAll("nav .ndi[onclick*=\"'interview'\"], nav .ndi[onclick*=\"'mock'\"]").length,
    certs: document.querySelectorAll("nav .ndi[onclick*=\"'certs'\"], nav .ndi[onclick*=\"'certranks'\"]").length,
    radarInCareer: !!document.querySelector("#ndrop-career .ndi[onclick*=\"'radar'\"]"),
    cipherFirst: document.querySelector('#ndrop-career .ndi').getAttribute('onclick').includes("'cipher'"),
  }));
  expect(nav).toEqual({ resume: 1, interview: 1, certs: 1, radarInCareer: true, cipherFirst: true });
  expect(fatals).toEqual([]);
});

test('home: Cipher is the primary door', async ({ page }) => {
  const fatals = await load(page);
  await expect(page.locator('#hp3-doors .hp3-cipher')).toBeVisible();
  await page.locator('#hp3-doors .hp3-cipher').click();
  await expect(page.locator('#page-cipher')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('urls: every page has a real path that loads directly, with its own canonical', async ({ page }) => {
  const fatals = [];
  page.on('pageerror', (e) => fatals.push(e.message));
  const cases = [
    ['/glossary', 'page-glossary', 'https://infosecdeck.com/glossary'],
    ['/cert-rankings', 'page-certranks', 'https://infosecdeck.com/cert-rankings'],
    ['/resume-roaster', 'page-roaster', 'https://infosecdeck.com/resume-roaster'],
    ['/domains/soc', 'page-domain', 'https://infosecdeck.com/domains/soc'],
    ['/home-lab/lab-siem', 'page-homelab-detail', 'https://infosecdeck.com/home-lab/lab-siem'],
  ];
  for (const [path, pageId, canonical] of cases) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.showPage === 'function');
    await expect(page.locator('#' + pageId)).toBeVisible();
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(canonical);
    expect(await page.evaluate(() => location.pathname)).toBe(path);
  }
  // a private page asks search engines to skip it
  await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showPage === 'function');
  await expect(page.locator('#page-auth')).toBeVisible();
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');
  // and a public one does not
  await page.evaluate(() => showPage('salary'));
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
  // assets still load from a nested path
  await page.goto('/domains/soc', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showDomain === 'function');
  expect(await page.evaluate(() => [...document.styleSheets].some((s) => s.href && s.href.includes('/css/styles.css')))).toBe(true);
  expect(fatals).toEqual([]);
});

test('urls: navigation pushes paths, Back and Forward restore pages, old #hash links are rewritten', async ({ page }) => {
  const fatals = [];
  page.on('pageerror', (e) => fatals.push(e.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showPage === 'function');
  await page.evaluate(() => showPage('glossary'));
  expect(await page.evaluate(() => location.pathname + location.hash)).toBe('/glossary');
  await page.evaluate(() => showDomain('soc'));
  expect(await page.evaluate(() => location.pathname)).toBe('/domains/soc');
  await page.goBack();
  await expect(page.locator('#page-glossary')).toBeVisible();
  expect(await page.evaluate(() => location.pathname)).toBe('/glossary');
  await page.goBack();
  await expect(page.locator('#page-home')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#page-glossary')).toBeVisible();
  // old shared links: /#page, /#domain-x, and a retired page id
  for (const [hash, path, pageId] of [['#certranks', '/cert-rankings', 'page-certranks'], ['#domain-soc', '/domains/soc', 'page-domain'], ['#reviews', '/feedback', 'page-feedback']]) {
    await page.goto('/' + hash, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.showPage === 'function');
    await expect(page.locator('#' + pageId)).toBeVisible();
    expect(await page.evaluate(() => location.pathname + location.hash)).toBe(path);
  }
  // an auth callback hash on / is left alone and lands on home
  await page.goto('/#access_token=abc&type=signup', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.showPage === 'function');
  await expect(page.locator('#page-home')).toBeVisible();
  expect(fatals).toEqual([]);
});

test('sign-up needs the terms box ticked, and AI pages do not overstate what is kept', async ({ page }) => {
  const fatals = await load(page);
  // sign-up page: unticked box blocks Google and magic link with an error, and links open the legal pages
  await page.evaluate(() => showPage('auth'));
  const consent = page.locator('#page-auth .auth-consent');
  await expect(consent).toContainText('Terms of Service');
  await expect(consent).toContainText('Privacy Policy');
  await expect(page.locator('#pauth-terms')).not.toBeChecked();
  await page.locator('#page-auth .pauth-google-btn').click();
  await expect(page.locator('#pauth-error')).toContainText(/agree to the Terms/i);
  await expect(consent).toHaveClass(/auth-consent--err/);
  await page.locator('#pauth-magic-email').fill('someone@example.com');
  await page.locator('#pauth-submit-magic').click();
  await expect(page.locator('#pauth-error')).toContainText(/agree to the Terms/i);
  await page.locator('#pauth-terms').check();
  await expect(consent).not.toHaveClass(/auth-consent--err/);
  expect(await page.evaluate(() => _requireTerms('pauth-terms', 'pauth-error'))).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('isd_terms'))).toBe(await page.evaluate(() => TERMS_VERSION));
  await consent.locator('a', { hasText: 'Terms of Service' }).click();
  await expect(page.locator('#page-tos')).toBeVisible();
  // sign-up modal: same rule, and a stored agreement pre-ticks the box on the next visit
  await page.evaluate(() => { localStorage.removeItem('isd_terms'); showPage('home'); openAuthModal('signup'); });
  await expect(page.locator('#auth-terms')).not.toBeChecked();
  await page.locator('#auth-modal .auth-google-btn').click();
  await expect(page.locator('#auth-error-magic')).toContainText(/agree to the Terms/i);
  await page.locator('#auth-modal .auth-consent a', { hasText: 'Privacy Policy' }).click();
  await expect(page.locator('#page-privacy')).toBeVisible();
  await expect(page.locator('#auth-modal')).not.toHaveClass(/open/);
  await page.evaluate(() => localStorage.setItem('isd_terms', TERMS_VERSION));
  await page.reload();
  await page.waitForFunction(() => typeof window.showPage === 'function');
  expect(await page.evaluate(() => document.getElementById('auth-terms').checked)).toBe(true);
  // the resume tools save the analysis, so they must not claim nothing is stored
  const text = await page.evaluate(() => ['page-roaster', 'page-pivot'].map((id) => document.getElementById(id).textContent).join(' '));
  expect(text).not.toMatch(/never stored|not stored|beyond this session/i);
  expect(text).toMatch(/analysis is saved to your account/i);
  expect(fatals).toEqual([]);
});


test('privacy: nothing is requested from Google before consent, and fonts are self-hosted', async ({ page }) => {
  const google = [];
  page.on('request', (r) => { if (/googleapis|gstatic|googletagmanager|google-analytics/.test(r.url())) google.push(r.url()); });
  await page.route('**/googletagmanager.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  const fatals = await load(page);
  await expect(page.locator('#cookie-banner')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px "Space Grotesk"'))).toBe(true);
  expect(google).toEqual([]);
  // declining keeps it that way
  await page.click('.cookie-btn-decline');
  await page.waitForTimeout(300);
  expect(google).toEqual([]);
  // accepting loads the analytics tag, and cookie settings can reopen the banner
  await page.evaluate(() => openCookieSettings());
  await expect(page.locator('#cookie-banner')).toBeVisible();
  await page.click('.cookie-btn-accept');
  await expect.poll(() => google.some((u) => u.includes('googletagmanager.com'))).toBe(true);
  expect(fatals).toEqual([]);
});

test('legal pages and pricing say what the product does', async ({ page }) => {
  const fatals = await load(page);
  const text = async (id) => page.evaluate((i) => document.getElementById(i).textContent.replace(/\s+/g, ' '), id);
  const privacy = await text('page-privacy');
  for (const s of ['PO Box 102, Berrien Springs, MI 49103', 'Anthropic', 'Resend', 'Supabase', 'December 28, 2026', 'Delete my account'.replace('Delete my account', 'Deleting your account')]) {
    expect(privacy).toContain(s);
  }
  expect(privacy).not.toMatch(/anonymized data|authentication cookies/i);
  const terms = await text('page-tos');
  for (const s of ['Lifetime plan', '30 days', 'AI Features', 'State of Michigan', '5 r\u00e9sum\u00e9 analyses', '3 career-pivot analyses']) expect(terms).toContain(s);
  expect(terms).not.toMatch(/7-day money-back|permanent access to the purchased feature/i);
  const pricing = await text('page-pricing');
  expect(pricing).toContain('Five deep AI analyses');
  expect(pricing).toContain('Full refund within 30 days');
  expect(pricing).not.toMatch(/no questions asked|One deep AI analysis/i);
  expect(fatals).toEqual([]);
});

test('profile: Your Data controls ask before deleting', async ({ page }) => {
  const fatals = await load(page);
  await page.evaluate(() => { showPage('profile'); document.getElementById('profile-auth-content').style.display = 'block'; });
  const section = page.locator('#your-data-section');
  await expect(section).toContainText('Download my data');
  await expect(section).toContainText('Delete my account');
  await expect(page.locator('#yd-confirm')).toBeHidden();
  await page.evaluate(() => ydAsk('account'));
  await expect(page.locator('#yd-confirm')).toBeVisible();
  await expect(page.locator('#yd-confirm-input')).toBeVisible();
  await expect(page.locator('#yd-confirm-text')).toContainText('cancels any active subscription');
  await page.evaluate(() => ydCancel());
  await expect(page.locator('#yd-confirm')).toBeHidden();
  await page.evaluate(() => ydAsk('chats'));
  await expect(page.locator('#yd-confirm-input')).toBeHidden();
  expect(fatals).toEqual([]);
});

test('AI output is shown as text, never as markup', async ({ page }) => {
  const fatals = await load(page);
  const evil = '<img src=x onerror="window.__pwn=1">';
  const attr = 'x" onmouseover="window.__pwn=1" y="';
  // roaster
  await page.evaluate(({ evil, attr }) => {
    showPage('roaster');
    rRenderResults({ score: 50, grade: 'C', verdict: 'v', summary: 's',
      dimensions: [{ name: evil, score: evil, note: evil }],
      feedback: [{ type: attr, title: evil, body: evil, quote: evil }],
      actions: [{ priority: attr, text: evil }] }, 'SOC (x)', 'T1 \u2014 y');
  }, { evil, attr });
  expect(await page.locator('#page-roaster img').count()).toBe(0);
  await expect(page.locator('#r-fb-list')).toContainText('<img src=x');
  expect(await page.locator('#r-fb-list [onmouseover], #r-action-list [onmouseover]').count()).toBe(0);
  // pivot
  await page.evaluate((evil) => {
    showPage('pivot');
    renderPivotResults({ readiness: 50, readiness_label: evil, summary: evil, timeline: evil,
      transferable: [{ skill: evil, note: evil, strength: evil }], gaps: [{ area: evil, note: evil, priority: evil }],
      certifications: [{ order: evil, name: evil, why: evil, timeline: evil }],
      phases: [{ name: evil, duration: evil, focus: evil }], steps: [{ action: evil, detail: evil, timeframe: evil }] }, 'a', 'b', false);
  }, evil);
  expect(await page.locator('#page-pivot img').count()).toBe(0);
  await expect(page.locator('#pv-steps')).toContainText('<img src=x');
  // ATS scanner
  await page.evaluate((evil) => {
    showPage('ats');
    atsRenderResults({ match_score: 50, match_label: evil, verdict: evil, apply_recommendation: evil,
      matched_keywords: [evil], missing_keywords: [evil], strengths: [{ area: evil, note: evil }],
      skill_gaps: [{ importance: evil, skill: evil, note: evil }], recommendations: [{ priority: evil, action: evil, detail: evil }] });
  }, evil);
  expect(await page.locator('#page-ats img').count()).toBe(0);
  await expect(page.locator('#ats-matched-kw')).toContainText('<img src=x');
  // mock interview scorecard
  await page.evaluate((evil) => {
    showPage('mock');
    _mock.qaHistory = [{ question: evil, feedback: evil, score: evil, fillerWords: 2 }];
    _mockRenderScorecard({ hire_recommendation: evil, overall_score: 5, summary: evil, top_strength: evil, top_improvement: evil,
      next_session_focus: evil, dimension_scores: { technical_accuracy: evil } });
  }, evil);
  expect(await page.locator('#page-mock img').count()).toBe(0);
  await expect(page.locator('#msc-breakdown')).toContainText('<img src=x');
  // roadmap, briefing, negotiation script, job fit
  await page.evaluate((evil) => {
    showPage('career-ladder');
    renderRoadmap({ summary: evil, estimated_timeline: evil, phases: [{ label: evil, theme: evil, milestones: [{ type: evil, title: evil, desc: evil, priority: evil }] }] });
    showPage('news');
    renderBriefing({ briefing_intro: evil, is_pro: true, generated_at: new Date().toISOString(),
      articles: [{ source: evil, urgency: evil, link: 'javascript:window.__pwn=1', title: evil, summary: evil, why_it_matters: evil, tags: [evil] }] });
    showPage('salary');
    _renderNegotiationScript({ opening: evil, success_likelihood: evil, tips: [evil] }, 100, 120);
    _renderJobFit({ fit_label: evil, fit_score: evil, honest_take: evil, dimension_scores: { experience: evil }, gaps: [{ gap: evil, how_to_close: evil }], recommendation: evil });
  }, evil);
  for (const sel of ['#crw-result', '#news-feed', '#sng-output', '#jfa-output']) expect(await page.locator(sel + ' img').count()).toBe(0);
  expect(await page.locator('#news-feed a.nb-title').getAttribute('href')).toBe('#');
  expect(await page.evaluate(() => window.__pwn)).toBeUndefined();
  expect(fatals).toEqual([]);
});

test('radar: shows no profile until rated, counts tracked certs, labels targets and keeps labels in view', async ({ page }) => {
  const fatals = await load(page);
  // a completed Security+ in the tracker counts toward the SOC role
  await page.evaluate(() => { localStorage.removeItem('isd_radar'); localStorage.setItem('isd_cert_prog', JSON.stringify({ 'sec-plus': 'done' })); });
  await page.reload();
  await page.waitForFunction(() => typeof window.showPage === 'function');
  await page.evaluate(() => showPage('radar'));
  // nothing rated yet: no "Met" status, no profile polygon, a prompt instead of gaps
  await expect(page.locator('#radar-gaps')).toContainText('Move the sliders');
  expect(await page.getAttribute('#radar-current-poly', 'points')).toBe('');
  await expect(page.locator('#rv-tech')).toHaveText('–');
  // targets read as targets, not as a maximum
  await expect(page.locator('#rt-tech')).toContainText(/^Target \d+$/);
  // certs slider was set from the tracker, with a note saying so
  expect(await page.inputValue('#rs-certs')).toBe('3'); // one entry-level cert
  await expect(page.locator('#rsl-auto-note-certs')).toContainText('1 certification');
  // moving a slider starts the comparison; the certs value then follows the member's own choice
  await page.locator('#rs-tech').fill('7');
  await page.locator('#rs-tech').dispatchEvent('input');
  await expect(page.locator('#rv-tech')).toHaveText('7');
  expect((await page.getAttribute('#radar-current-poly', 'points')).length).toBeGreaterThan(10);
  await page.locator('#rs-certs').fill('2');
  await page.locator('#rs-certs').dispatchEvent('input');
  await page.selectOption('#radar-role', 'pt');
  expect(await page.inputValue('#rs-certs')).toBe('2');
  // every axis label fits inside the drawing
  const clipped = await page.evaluate(() => {
    const svg = document.getElementById('radar-svg');
    const vb = svg.viewBox.baseVal;
    return [...document.querySelectorAll('#radar-labels text')].filter((t) => {
      const b = t.getBBox();
      return b.x < vb.x || b.x + b.width > vb.x + vb.width;
    }).length;
  });
  expect(clipped).toBe(0);
  expect(fatals).toEqual([]);
});
