// Reads the open lists and keeps one catalogue out of them.
import { createHash } from 'node:crypto';

export const LISTS = {
  pa: 'https://raw.githubusercontent.com/public-apis/public-apis/master/README.md',
  pal: 'https://raw.githubusercontent.com/public-api-lists/public-api-lists/master/README.md',
  ms: 'https://raw.githubusercontent.com/marcelscruz/public-apis/main/README.md',
};
// Somebody else's weekly test of the first list, run from another country. See elsewhere() below.
export const OPINION = 'https://raw.githubusercontent.com/polygonlab-ai/public-apis-health/main/data/apis.json';

export const norm = u => u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].replace(/\/+$/, '');
export const idOf = u => createHash('sha256').update(norm(u)).digest('hex').slice(0, 10);

const CAT = { 'Anti Malware': 'Anti-Malware', 'Test Data & Mock APIs': 'Test Data', Tests: 'Test Data', Sport: 'Sports & Fitness', Sports: 'Sports & Fitness', Games: 'Games & Comics', Art: 'Art & Design', Science: 'Science & Math', Math: 'Science & Math', Food: 'Food & Drink', 'Cloud Storage': 'Cloud Storage & File Sharing', Text: 'Text Analysis', 'AI & Machine Learning': 'Machine Learning', 'Authentication': 'Authentication & Authorization', Vehicles: 'Vehicle' };
const SKIP = new Set(['MCP Servers', 'APILayer APIs']); // plugins for AI apps, and a sponsor's block that repeats entries below
const clean = s => s.replace(/<[^>]*>/g, '').replace(/[`*]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();

function publicHost(u) {
  let h; try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || x.username || x.password) return false; h = x.hostname; } catch { return false; }
  return h.includes('.') && !/^[\d.]+$/.test(h) && !h.includes(':') && !/\.(local|internal|localhost|test|invalid)$/i.test(h);
}

/** Rows of a list: | [Name](link) | Description | Auth | HTTPS | CORS | */
export function parse(md, { anyHost = false } = {}) {
  const out = new Map(); let cat = '';
  for (const line of md.split('\n')) {
    const h = line.match(/^#{2,3} +(.+?)\s*$/); if (h) { cat = clean(h[1]); continue; }
    const m = line.match(/^\|\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*\|(.*)$/); if (!m || !cat || SKIP.has(cat)) continue;
    const c = m[3].split('|').map(clean); if (c.length < 4) continue;
    if (!anyHost && !publicHost(m[2])) continue;
    const auth = /^(no|)$/i.test(c[1]) ? 0 : /oauth/i.test(c[1]) ? 2 : 1, id = idOf(m[2]);
    if (!out.has(id)) out.set(id, { id, name: clean(m[1]).slice(0, 80), url: m[2].replace(/([?&])utm_[^&#]*/g, '$1').replace(/[?&]+$/, ''), desc: c[0].slice(0, 160), cat: CAT[cat] || cat, auth });
  }
  return out;
}

const nameKey = a => a.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') + '|' + a.cat;
const host = a => new URL(a.url).hostname.replace(/^www\./, '');

/** Ids that answered someone else's test in the last three weeks. Some servers hang up on GitHub,
 * and those shouldn't be crossed out for it. */
export function elsewhere(json, now) {
  return (json?.apis || []).filter(a => ['responds', 'access_denied'].includes(a.test?.result) && now - Date.parse(a.test.tested_on) < 21 * 864e5).map(a => idOf(a.url)).sort();
}

/** Merge fresh lists into the catalogue. A list that suddenly shrinks is ignored for the day. */
export function merge(cat, lists, today, keepDays = 30) {
  const notes = [], day = 864e5;
  for (const [src, rows] of Object.entries(lists)) {
    const had = [...cat.values()].filter(a => a.src.includes(src)).length;
    if (!rows || rows.size < had * 0.7) { notes.push(`${src}: skipped, ${rows ? rows.size : 'no'} rows against ${had}`); continue; }
    for (const a of cat.values()) if (a.src.includes(src) && !rows.has(a.id)) a.src = a.src.filter(s => s !== src);
    // the lists overlap under different links: same name in the same category, or the same server, is the same API
    const others = [...cat.values()].filter(a => !a.src.includes(src)), names = new Set(others.map(nameKey)), hosts = new Set(others.map(host)), busy = {};
    for (const a of [...cat.values(), ...rows.values()]) busy[host(a)] = (busy[host(a)] || 0) + 1;
    let added = 0, twins = 0;
    for (const [id, r] of rows) {
      const a = cat.get(id);
      if (!a && (names.has(nameKey(r)) || (hosts.has(host(r)) && busy[host(r)] <= 6))) { twins++; continue; }
      if (!a) { cat.set(id, { ...r, src: [src], added: today }); added++; continue; }
      if (!a.src.includes(src)) a.src = [...a.src, src].sort();
      if (a.src[0] === src) Object.assign(a, { name: r.name, url: r.url, desc: r.desc, cat: r.cat, auth: r.auth }); // first list wins on wording
      delete a.gone;
    }
    notes.push(`${src}: ${rows.size} rows, ${added} new, ${twins} already in the book`);
  }
  for (const a of [...cat.values()]) {
    if (a.src.length) continue;
    a.gone ||= today;
    if (Date.parse(today) - Date.parse(a.gone) >= keepDays * day) cat.delete(a.id); // out of every list for a month
  }
  return notes;
}
