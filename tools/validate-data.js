#!/usr/bin/env node
// Validates data/*.js (the site's content). No dependencies. Run before committing content changes:
//   node tools/validate-data.js
// Exits 1 and lists every problem if anything is wrong. CI and the weekly research agent both run it.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DIR = path.join(__dirname, '..', 'data');
const FILES = ['certs', 'domains', 'roles', 'glossary', 'tools', 'events', 'training', 'salaries', 'ladder', 'icons', 'pages'];
const problems = [];
const bad = (where, msg) => problems.push(`${where}: ${msg}`);

// Load every data file into one shared sandbox, exactly as the browser does.
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of FILES) {
  const file = path.join(DIR, f + '.js');
  if (!fs.existsSync(file)) { bad(f, 'file missing'); continue; }
  try { vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file }); }
  catch (e) { bad(f, 'does not parse: ' + e.message); }
}
const data = sandbox.window.ISD_DATA || {};

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isUrl = (v) => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
const need = (where, obj, fields) => fields.forEach((f) => { if (!isStr(obj[f])) bad(where, `missing or empty "${f}"`); });
const provenance = (where, r) => {
  if ('verified' in r && !isDate(r.verified)) bad(where, `"verified" must be YYYY-MM-DD, got ${JSON.stringify(r.verified)}`);
  if ('source' in r && !isUrl(r.source)) bad(where, `"source" must be an https URL, got ${JSON.stringify(r.source)}`);
  if ('verified' in r && !('source' in r)) bad(where, '"verified" requires a "source" URL');
};
const links = (where, arr) => {
  if (!Array.isArray(arr)) return bad(where, '"links" must be an array');
  arr.forEach((l, i) => { if (!isUrl(l.l)) bad(`${where}.links[${i}]`, `bad url ${JSON.stringify(l.l)}`); if (!isStr(l.tx)) bad(`${where}.links[${i}]`, 'missing label "tx"'); });
};
const dupes = (where, names) => {
  const seen = new Set();
  names.forEach((n) => { const k = String(n).toLowerCase(); if (seen.has(k)) bad(where, `duplicate "${n}"`); seen.add(k); });
};

// certs
const TIER_CLASSES = new Set(['tier-entry', 'tier-mid', 'tier-senior', 'tier-principal', 'tier-exec', 'entry', 'mid', 'senior', 'principal', 'exec']);
const certs = data.certs || {};
Object.entries(certs).forEach(([id, c]) => {
  const w = `certs.${id}`;
  need(w, c, ['name', 'issuer', 'tier', 'desc']);
  if (!TIER_CLASSES.has(c.tierClass)) bad(w, `unknown tierClass ${JSON.stringify(c.tierClass)}`);
  if (!Array.isArray(c.domains) || !c.domains.length) bad(w, '"domains" must be a non-empty array');
  if (!Array.isArray(c.tags)) bad(w, '"tags" must be an array');
  links(w, c.links);
  provenance(w, c);
});
Object.entries(data.certAliases || {}).forEach(([alias, target]) => {
  if (!certs[target]) bad(`certAliases.${alias}`, `points at unknown cert "${target}"`);
  if (certs[alias]) bad(`certAliases.${alias}`, 'alias id is also a real cert id');
});

// domains
const domains = data.domains || {};
Object.entries(domains).forEach(([id, d]) => {
  const w = `domains.${id}`;
  need(w, d, ['icon', 'name', 'tag', 'salary', 'overview', 'day']);
  ['jobs', 'skills', 'tools', 'certs'].forEach((f) => { if (!Array.isArray(d[f]) || !d[f].length) bad(w, `"${f}" must be a non-empty array`); });
  (d.certs || []).forEach((c, i) => { need(`${w}.certs[${i}]`, c, ['n', 'i', 'd']); links(`${w}.certs[${i}]`, c.links); });
  (d.jobs || []).forEach((j, i) => need(`${w}.jobs[${i}]`, j, ['t', 's', 'd']));
  if ('steps' in d && (!Array.isArray(d.steps) || d.steps.length !== 6)) bad(w, '"steps" must have exactly 6 entries (the page says "6 Steps")');
});

// roles
Object.entries(data.roles || {}).forEach(([id, r]) => {
  const w = `roles.${id}`;
  need(w, r, ['title', 'domain', 'domainId', 'salary', 'level', 'desc']);
  if (r.domainId && !domains[r.domainId]) bad(w, `domainId "${r.domainId}" has no domain page`);
});

// glossary
const gl = data.glossary || [];
gl.forEach((g, i) => need(`glossary[${i}] (${g && g.t})`, g, ['t', 'd']));
dupes('glossary', gl.map((g) => g.t));

// tools
const TOOL_TIERS = new Set(['paid', 'freemium', 'free', 'open-source']);
const tools = data.tools || [];
tools.forEach((t) => {
  const w = `tools.${t.name}`;
  need(w, t, ['name', 'vendor', 'cat', 'desc']);
  if (!TOOL_TIERS.has(t.tier)) bad(w, `unknown tier ${JSON.stringify(t.tier)}`);
  if ('url' in t && !isUrl(t.url)) bad(w, `bad url ${JSON.stringify(t.url)}`);
  provenance(w, t);
});
dupes('tools', tools.map((t) => t.name));

// events
const EVENT_TYPES = new Set(['conference', 'ctf', 'webinar', 'training']);
(data.events || []).forEach((e) => {
  const w = `events.${e.name}`;
  need(w, e, ['name', 'type', 'desc']);
  if (!EVENT_TYPES.has(e.type)) bad(w, `unknown type ${JSON.stringify(e.type)}`);
  if (!isUrl(e.url)) bad(w, `bad url ${JSON.stringify(e.url)}`);
  if (!e.ongoing && !e.tba && !isDate(e.date)) bad(w, 'needs a date (YYYY-MM-DD), or ongoing:true, or tba:true');
  if (e.date && e.tba) bad(w, 'has both a date and tba:true');
  if ('end' in e && (!isDate(e.end) || !e.date || e.end < e.date)) bad(w, '"end" must be a YYYY-MM-DD date on or after "date"');
  provenance(w, e);
});

// training
const tr = data.training || [];
tr.forEach((p) => {
  const w = `training.${p.id}`;
  need(w, p, ['id', 'cat', 'name', 'inst', 'desc']);
  if (!isUrl(p.url)) bad(w, `bad url ${JSON.stringify(p.url)}`);
});
dupes('training ids', tr.map((p) => p.id));

// salaries
Object.entries(data.calcBaseSal || {}).forEach(([k, v]) => {
  if (!(typeof v.min === 'number' && typeof v.max === 'number' && v.min > 0 && v.min <= v.max)) bad(`calcBaseSal.${k}`, `min/max must be positive numbers with min <= max, got ${JSON.stringify(v)}`);
});
// every role the calculator offers needs a base range: a mapped salary-table row, or an entry in calcBaseSal
Object.entries(data.calcRoleRows || {}).forEach(([k, title]) => {
  if (!data.roles[k]) bad(`calcRoleRows.${k}`, 'is not a role id');
  if (!(data.salData || []).some((r) => r.title === title)) bad(`calcRoleRows.${k}`, `no salData row titled ${JSON.stringify(title)}`);
});
Object.keys(data.roles || {}).forEach((k) => {
  if (!(data.calcRoleRows || {})[k] && !(data.calcBaseSal || {})[k]) bad(`roles.${k}`, 'has no calculator base: add it to calcRoleRows or calcBaseSal');
});
Object.entries(data.certBonuses || {}).forEach(([k, v]) => { if (typeof v !== 'number' || v < 0 || v > 0.5) bad(`certBonuses.${k}`, `bonus ${v} is not a fraction between 0 and 0.5`); });
(data.salData || []).forEach((s, i) => {
  const w = `salData[${i}] (${s.title})`;
  need(w, s, ['title', 'domain']);
  if (![s.min, s.mid, s.max].every((n) => typeof n === 'number' && n > 0)) bad(w, 'min/mid/max must be positive numbers');
  else if (!(s.min <= s.mid && s.mid <= s.max)) bad(w, `expected min <= mid <= max, got ${s.min}/${s.mid}/${s.max}`);
});

// ladder: 5 tier rows x 10 domain columns; every badge must point at a real cert
if (data.ladder && Array.isArray(data.ladder.rows)) {
  const rows = data.ladder.rows;
  if (rows.length !== 5) bad('ladder', `expected 5 tier rows, found ${rows.length}`);
  const placed = new Set();
  rows.forEach((row) => {
    if (!Array.isArray(row.cols) || row.cols.length !== 10) bad(`ladder.${row.key}`, 'expected 10 domain columns');
    (row.cols || []).forEach((col, ci) => col.forEach((b) => {
      if (b.more !== undefined) return;
      const w = `ladder.${row.key}[${ci}].${b.id}`;
      if (!data.certs[b.id] && !data.certAliases[b.id]) bad(w, 'id is not in certs or certAliases');
      if (!/^tier-(entry|mid|senior|principal|exec)$/.test(b.tier || '')) bad(w, `bad tier "${b.tier}"`);
      if (b.kind !== 'vn' && b.kind !== 'vs') bad(w, `kind must be vn or vs, got "${b.kind}"`);
      ['short', 'full', 'desc'].forEach((f) => { if (!b[f] || typeof b[f] !== 'string') bad(w, `missing ${f}`); });
      placed.add(data.certAliases[b.id] || b.id);
    }));
  });
  // certs with no ladder badge are allowed (the Certifications page lists them all), but report them so a new cert isn't forgotten
  const unplaced = Object.keys(data.certs).filter((k) => !placed.has(k));
  if (process.argv.includes('--ladder')) console.log(`certs without a ladder badge (${unplaced.length}): ` + unplaced.join(', '));
} else bad('ISD_DATA', '"ladder" is not defined');

// icons: every mapped emoji must point at a symbol that exists in the sprite in index.html
if (data.icons && data.icons.map) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const have = new Set([...html.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map((m) => m[1]));
  Object.entries(data.icons.map).forEach(([emoji, v]) => { if (!have.has(v.i)) bad(`icons.${emoji}`, `no sprite symbol "i-${v.i}" in index.html`); });
} else bad('ISD_DATA', '"icons" is not defined');

// pages: every .page in index.html needs a unique tab title and a sensible meta description
if (data.pageMeta) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const ids = [...html.matchAll(/<div class="page[^"]*" id="page-([\w-]+)"/g)].map((m) => m[1]);
  const meta = data.pageMeta;
  ids.forEach((id) => { if (!meta[id]) bad(`pageMeta.${id}`, 'no entry for this page in data/pages.js'); });
  Object.keys(meta).forEach((id) => { if (!ids.includes(id)) bad(`pageMeta.${id}`, 'no such page in index.html'); });
  const titles = new Set(), descs = new Set();
  Object.entries(meta).forEach(([id, m]) => {
    const w = `pageMeta.${id}`;
    if (!isStr(m.t) || m.t.length > 48) bad(w, '"t" must be 1-48 characters (the site name is appended)');
    if (!isStr(m.d) || m.d.length < 40 || m.d.length > 175) bad(w, '"d" must be 40-175 characters');
    if (titles.has(m.t)) bad(w, `duplicate title "${m.t}"`); titles.add(m.t);
    if (descs.has(m.d)) bad(w, 'duplicate description'); descs.add(m.d);
  });
  // URL paths: unique, URL-safe, and not shadowing a real file or folder in the site root
  const paths = new Map(), taken = new Set(fs.readdirSync(path.join(__dirname, '..')).map((f) => f.replace(/\.[a-z]+$/, '')));
  Object.entries(meta).forEach(([id, m]) => {
    if (id === 'home' || id === 'domain' || id === 'homelab-detail') { if (m.p) bad(`pageMeta.${id}`, 'must not set "p"'); return; }
    const p = m.p || id;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p)) bad(`pageMeta.${id}`, `path "${p}" must be lowercase letters, digits and hyphens`);
    if (taken.has(p)) bad(`pageMeta.${id}`, `path "${p}" shadows a file or folder in the site root`);
    if (paths.has(p)) bad(`pageMeta.${id}`, `path "${p}" is already used by ${paths.get(p)}`);
    paths.set(p, id);
  });
  // vercel.json, serve.json and sitemap.xml are generated from the above
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'sync-routes.js'), '--check'], { encoding: 'utf8' });
  if (r.status !== 0) bad('routes', (r.stderr || r.stdout || 'tools/sync-routes.js --check failed').trim());
} else bad('ISD_DATA', '"pageMeta" is not defined');

// every data set must be present
['certs', 'certAliases', 'domains', 'roles', 'glossary', 'tools', 'events', 'training', 'calcBaseSal', 'calcRoleRows', 'certBonuses', 'salData']
  .forEach((k) => { if (data[k] === undefined) bad('ISD_DATA', `"${k}" is not defined`); });

if (problems.length) {
  console.error(`data validation FAILED (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  problems.forEach((p) => console.error('  - ' + p));
  process.exit(1);
}
const count = (v) => (Array.isArray(v) ? v.length : Object.keys(v).length);
console.log('data OK — ' + ['certs', 'domains', 'roles', 'glossary', 'tools', 'events', 'training', 'salData'].map((k) => `${k}: ${count(data[k])}`).join(', '));
