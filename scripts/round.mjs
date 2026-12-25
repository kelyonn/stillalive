// One round: reread the lists once a day, call what's due, save, and build the page's data.
import { store } from './store.mjs';
import { LISTS, OLD_LIST, parse, merge } from './lists.mjs';
import { fresh, step, ourFault, dayMark, markOf, alive, DAY } from './rules.mjs';
import { callAll } from './call.mjs';
import { build } from './build.mjs';
import { pathToFileURL } from 'node:url';

export async function round({ dir = 'data', site = 'site', now = Date.now(), lists = LISTS, old = OLD_LIST, fetcher = fetch, log = console.log, call = {} } = {}) {
  const db = store(dir), cat = db.catalogue(), st = db.state(), meta = db.meta(), today = new Date(now).toISOString().slice(0, 10);
  let marks = db.marks('today.tsv');

  if (meta.day !== today) {
    if (meta.day) { // fold the finished day into its month
      const f = `history/${meta.day.slice(0, 7)}.tsv`, h = db.marks(f), d = +meta.day.slice(8);
      for (const id of new Set([...h.keys(), ...marks.keys()])) h.set(id, (h.get(id) || '').padEnd(d - 1, '-').slice(0, d - 1) + dayMark(marks.get(id)));
      db.saveMarks(f, h, 'id, then one mark a day: 1 fine, 2 refused, s slow, ~ some failed, 0 all failed, - none');
    }
    marks = new Map(); meta.day = today; meta.rounds = [];
    const get = async u => { try { const r = await fetcher(u, { signal: AbortSignal.timeout(30000) }); return r.ok ? parse(await r.text(), call.parse) : null; } catch { return null; } };
    const got = {}; for (const [k, u] of Object.entries(lists)) got[k] = await get(u);
    merge(cat, got, today).forEach(n => log(n));
    if (old && !meta.old) { // once: links only the older copy has, kept out of the book until they answer
      const rows = await get(old); let n = 0;
      if (rows?.size) { for (const [id, r] of rows) if (!cat.has(id)) { cat.set(id, { ...r, src: [], added: today, old: 1 }); n++; } meta.old = today; log(`older copy: ${n} to try`); }
    }
    for (const id of st.keys()) if (!cat.has(id)) st.delete(id);
  }

  const ends = db.endpoints(), jobs = [];
  for (const a of cat.values()) {
    const s = st.get(a.id) || fresh(); st.set(a.id, s);
    if (s.due <= now) jobs.push({ id: a.id, url: a.url, api: ends[a.url], proven: s.proven });
  }
  log(`calling ${jobs.length} of ${cat.size}`);
  const t0 = Date.now(), res = await callAll(jobs, { agent: call.agent || agent(), fetcher, log, ...call });
  const skip = ourFault(st, res);
  if (skip) log('Too many healthy APIs failed at once. Treating it as our own network and leaving every state as it was.');
  else for (const [id, r] of res) {
    const s = step(st.get(id), r, now); if (r.proven) s.proven = 1; st.set(id, s);
    marks.set(id, (marks.get(id) || '') + markOf(s));
    const a = cat.get(id);
    if (a.old) { // an old link joins after three good answers and is let go after two weeks of silence
      a.old = alive(s.k) ? a.old + 1 : 1;
      if (a.old > 3) { delete a.old; a.src = ['old']; a.added = today; } else if (s.since && now - s.since > 14 * DAY) { cat.delete(id); st.delete(id); marks.delete(id); }
    }
  }
  if (!skip) { delete meta.seed; meta.last = now; meta.rounds.push(new Date(now).toISOString().slice(11, 16)); }
  db.saveCatalogue(cat); db.saveState(st); db.saveMarks('today.tsv', marks, `${today}, one mark a check`); db.saveMeta(meta);
  log(`done in ${Math.round((Date.now() - t0) / 1000)}s`);
  return build({ dir, site, now });
}
const agent = () => `stillalive/1.0${process.env.GITHUB_REPOSITORY ? ` (+https://github.com/${process.env.GITHUB_REPOSITORY})` : ''}`;
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log(await round());
