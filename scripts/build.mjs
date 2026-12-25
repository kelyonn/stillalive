// Turns the text files into the one file the page reads.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { store } from './store.mjs';
import { dayMark } from './rules.mjs';

export const STATES = ['up', 'refused', 'missed', 'dead', 'slow', 'down', 'new'];
export function build({ dir = 'data', site = 'site', now = Date.now(), days = 30 } = {}) {
  const db = store(dir), st = db.state(), meta = db.meta(), today = db.marks('today.tsv');
  const months = new Map(db.months().slice(-3).map(f => [f.slice(0, 7), db.marks(`history/${f}`)])), ends = db.endpoints(), other = db.elsewhere();
  const dayList = Array.from({ length: days }, (_, i) => new Date(Date.parse(meta.day || new Date(now)) - (days - 1 - i) * 864e5).toISOString().slice(0, 10));
  const all = [...db.catalogue().values()], cats = [...new Set(all.map(a => a.cat))].sort(), count = Object.fromEntries(STATES.map(s => [s, 0]));
  const apis = all.map(a => {
    const s = st.get(a.id), hangsUp = (s?.s === 'down' || s?.s === 'dead') && other.has(a.id); // silent to us, fine for others
    const name = !s || s.s === 'new' ? 'new' : hangsUp || (s.s === 'up' && s.k === 'r') ? 'refused' : s.s; count[name]++;
    const hist = dayList.map(d => d === meta.day ? dayMark(today.get(a.id)) : months.get(d.slice(0, 7))?.get(a.id)?.[+d.slice(8) - 1] || '-').join('').replace(/^-+/, '');
    return [a.name, new URL(a.url).hostname.replace(/^www\./, ''), a.url, a.desc, cats.indexOf(a.cat), a.auth, STATES.indexOf(name), s?.code || 0, hangsUp ? 'x' : s?.k || '', hist, s?.ms || 0, s?.since ? Math.round(s.since / 1000) : 0, s?.proven && ends[a.url] ? 1 : 0];
  });
  writeFileSync(join(site, 'data.json'), JSON.stringify({ checked: Math.round(meta.last / 1000), seed: meta.seed, day: meta.day, cats, count, apis }));
  return count;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log(build());
