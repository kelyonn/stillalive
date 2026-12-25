// Plain text files, one line per API, so a day's changes stay small in git.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fresh } from './rules.mjs';

const text = f => existsSync(f) ? readFileSync(f, 'utf8') : '';
const put = (f, s) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };
const byId = (a, b) => a[0] < b[0] ? -1 : 1;

export function store(dir) {
  const p = (...x) => join(dir, ...x);
  return {
    catalogue() { const t = text(p('apis.json')); return new Map((t ? JSON.parse(t) : []).map(a => [a.id, a])); },
    saveCatalogue(m) { put(p('apis.json'), '[\n' + [...m].sort(byId).map(([, a]) => JSON.stringify(a)).join(',\n') + '\n]\n'); },
    endpoints() { const t = text(p('endpoints.json')); return t ? JSON.parse(t) : {}; },
    // id, state, failing since (seconds), fails, usual ms, slow run, last kind, last code, next due (seconds), proven
    state() {
      return new Map(text(p('state.tsv')).split('\n').filter(l => l && l[0] !== '#').map(l => {
        const [id, s, since, fails, ms, run, k, code, due, proven] = l.split('\t');
        return [id, { ...fresh(), s, since: since * 1000, fails: +fails, ms: +ms, run: +run, k, code: +code, due: due * 1000, proven: +proven }];
      }));
    },
    saveState(m) {
      put(p('state.tsv'), '#id\tstate\tfailing_since\tfails\tusual_ms\tslow_run\tlast\tcode\tnext_due\tproven\n' + [...m].sort(byId).map(([id, s]) =>
        [id, s.s, Math.round(s.since / 1000), s.fails, s.ms, s.run, s.k, s.code, Math.round(s.due / 1000), s.proven].join('\t')).join('\n') + '\n');
    },
    elsewhere() { return new Set(text(p('elsewhere.txt')).split('\n').filter(Boolean)); },
    saveElsewhere(ids) { put(p('elsewhere.txt'), ids.join('\n') + '\n'); },
    meta() { const t = text(p('meta.json')); return t ? JSON.parse(t) : { day: '', rounds: [], last: 0 }; },
    saveMeta(m) { put(p('meta.json'), JSON.stringify(m, null, 1) + '\n'); },
    marks(f) { const L = text(p(f)).split('\n').filter(l => l && l[0] !== '#'); return new Map(L.map(l => l.split('\t'))); },
    saveMarks(f, m, head) { put(p(f), `#${head}\n` + [...m].sort(byId).map(x => x.join('\t')).join('\n') + '\n'); },
    months() { return existsSync(p('history')) ? readdirSync(p('history')).filter(f => /^\d{4}-\d\d\.tsv$/.test(f)).sort() : []; },
  };
}
