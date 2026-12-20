#!/usr/bin/env node
// Checks every URL in data/*.js and reports content freshness. No dependencies, no LLM, no cost.
//   node tools/check-data-links.js              # links + freshness, human-readable
//   node tools/check-data-links.js --markdown   # same, as a markdown report (used by CI / the weekly agent)
// Exit code 1 only for HARD link failures (404/410/DNS/timeouts after retry). Sites that block bots
// (403/429/999) and server errors (5xx) are reported as "unverified", never as failures.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DIR = path.join(__dirname, '..', 'data');
const FRESH_DAYS = 120; // records verified longer ago than this are "stale"
const MARKDOWN = process.argv.includes('--markdown');

const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.js'))) {
  vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), sandbox, { filename: f });
}
const data = sandbox.window.ISD_DATA;

// Collect urls with a label saying where each one lives.
const urls = new Map(); // url -> [labels]
const add = (u, label) => { if (typeof u === 'string' && /^https?:\/\//.test(u)) { if (!urls.has(u)) urls.set(u, []); urls.get(u).push(label); } };
Object.entries(data.certs).forEach(([id, c]) => { (c.links || []).forEach((l) => add(l.l, `certs.${id}`)); add(c.source, `certs.${id}.source`); });
Object.entries(data.domains).forEach(([id, d]) => (d.certs || []).forEach((c) => (c.links || []).forEach((l) => add(l.l, `domains.${id}`))));
data.tools.forEach((t) => { add(t.url, `tools.${t.name}`); add(t.source, `tools.${t.name}.source`); });
data.events.forEach((e) => { add(e.url, `events.${e.name}`); add(e.source, `events.${e.name}.source`); });
data.training.forEach((p) => add(p.url, `training.${p.id}`));

async function check(url) {
  const attempt = async (method) => {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(url, { method, redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; InfoSecDeckLinkCheck/1.0; +https://infosecdeck.com)' } });
      return r.status;
    } finally { clearTimeout(timer); }
  };
  try {
    let s = await attempt('HEAD');
    if (s >= 400) s = await attempt('GET'); // many servers mishandle HEAD
    return { url, status: s };
  } catch (e) { return { url, status: 0, error: e.name === 'AbortError' ? 'timeout' : (e.cause && e.cause.code) || e.message }; }
}
const classify = (r) => {
  if (r.status >= 200 && r.status < 400) return 'ok';
  if ([401, 403, 405, 429, 999].includes(r.status) || r.status >= 500) return 'unverified';
  if (r.status === 0 && (r.error === 'timeout' || r.error === 'ECONNRESET' || r.error === 'UND_ERR_SOCKET')) return 'unverified'; // bot-blocked or flaky, not provably dead
  return 'broken'; // 404, 410, other 4xx, DNS failure
};

(async () => {
  const list = [...urls.keys()];
  const results = []; let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const u = list[i++]; results.push(await check(u)); } }));
  const broken = results.filter((r) => classify(r) === 'broken');
  const unverified = results.filter((r) => classify(r) === 'unverified');

  // Freshness: records with provenance older than FRESH_DAYS, plus dated events that already passed.
  const today = new Date(); const ageDays = (d) => Math.floor((today - new Date(d + 'T12:00:00')) / 86400000);
  const stale = [];
  const scan = (kind, id, r) => { if (r.verified && ageDays(r.verified) > FRESH_DAYS) stale.push(`${kind}.${id} (verified ${r.verified}, ${ageDays(r.verified)} days ago)`); };
  Object.entries(data.certs).forEach(([id, c]) => scan('certs', id, c));
  data.tools.forEach((t) => scan('tools', t.name, t));
  data.events.forEach((e) => scan('events', e.name, e));
  const pastEvents = data.events.filter((e) => e.date && new Date(e.date + 'T23:59:59') < today).map((e) => `events.${e.name} (${e.date})`);
  const unverifiedRecords = { certs: Object.values(data.certs).filter((c) => !c.verified).length, tools: data.tools.filter((t) => !t.verified).length };

  const label = (u) => (urls.get(u) || []).slice(0, 3).join(', ');
  const out = [];
  if (MARKDOWN) {
    out.push(`## Content health — ${today.toISOString().slice(0, 10)}`, '', `Checked ${list.length} links: **${broken.length} broken**, ${unverified.length} unverified (bot-blocked or server error).`, '');
    out.push('### Broken links', broken.length ? broken.map((r) => `- ${r.url} → ${r.status || r.error} (${label(r.url)})`).join('\n') : '_none_', '');
    out.push('### Past events still listed', pastEvents.length ? pastEvents.map((x) => `- ${x}`).join('\n') : '_none_', '');
    out.push(`### Stale facts (verified more than ${FRESH_DAYS} days ago)`, stale.length ? stale.map((x) => `- ${x}`).join('\n') : '_none_', '');
    out.push('### Coverage', `Records with a \`verified\` date: certs ${Object.keys(data.certs).length - unverifiedRecords.certs}/${Object.keys(data.certs).length}, tools ${data.tools.length - unverifiedRecords.tools}/${data.tools.length}.`);
  } else {
    out.push(`links checked: ${list.length}  broken: ${broken.length}  unverified: ${unverified.length}`);
    broken.forEach((r) => out.push(`  BROKEN ${r.status || r.error}  ${r.url}  [${label(r.url)}]`));
    if (pastEvents.length) out.push('past events still listed:', ...pastEvents.map((x) => '  ' + x));
    if (stale.length) out.push(`stale facts (> ${FRESH_DAYS} days):`, ...stale.map((x) => '  ' + x));
    out.push(`verified-date coverage: certs ${Object.keys(data.certs).length - unverifiedRecords.certs}/${Object.keys(data.certs).length}, tools ${data.tools.length - unverifiedRecords.tools}/${data.tools.length}`);
  }
  console.log(out.join('\n'));
  process.exit(broken.length ? 1 : 0);
})();
