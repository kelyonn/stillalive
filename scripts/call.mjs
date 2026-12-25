// Makes the calls: one small GET each, polite to every server.
import { setTimeout as nap } from 'node:timers/promises';
import { alive, kindOf } from './rules.mjs';

const PARKED = /(^|\.)(hugedomains|sedoparking|sedo|dan|afternic|parkingcrew|bodis|domainmarket|buydomains)\.com$/i;

export async function call(url, { timeout = 10000, agent, fetcher = fetch } = {}) {
  const t0 = performance.now();
  try {
    const r = await fetcher(url, { redirect: 'follow', signal: AbortSignal.timeout(timeout), headers: { 'user-agent': agent, accept: 'application/json, text/html;q=0.9, */*;q=0.5' } });
    const ms = Math.round(performance.now() - t0);
    r.body?.cancel().catch(() => {});                 // the first line is all we need
    if (r.url && PARKED.test(new URL(r.url).hostname)) return { code: r.status, ms, kind: 'g' }; // the name is for sale
    return { code: r.status, ms, kind: kindOf(r.status) };
  } catch { return { code: 0, ms: Math.round(performance.now() - t0), kind: 'n' }; }
}

/** jobs: [{id, url, api?}]. Calls each host one at a time with a gap, many hosts side by side. */
export async function callAll(jobs, { lanes = 40, gap = 1000, retryAfter = 5000, budget = 40 * 60e3, agent, timeout, fetcher, log = () => {} }) {
  const end = Date.now() + budget, hosts = new Map(), out = new Map();
  for (const j of jobs) { const h = new URL(j.url).hostname; (hosts.get(h) || hosts.set(h, []).get(h)).push(j); }
  const queue = [...hosts.values()].map(v => [Math.random() - Math.min(v.length, 200) / 20, v]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // long queues first, the rest in a new order each time
  const lane = async () => {
    for (let q; (q = queue.shift());) {
      let silent = 0;
      for (let i = 0; i < q.length; i++) {
        if (Date.now() > end) return;                 // out of time: the rest stay unchecked, not failed
        const j = q[i];
        if (silent >= 3) { out.set(j.id, { code: 0, ms: 0, kind: 'n' }); continue; } // the whole server is quiet
        if (i) await nap(gap);
        let r = await call(j.api || j.url, { agent, timeout, fetcher });
        if (j.api) { if (r.kind === 'o') r.proven = 1; else if (!j.proven) { await nap(gap); r = await call(j.url, { agent, timeout, fetcher }); } }
        if (!alive(r.kind) && r.kind !== 'g') { await nap(retryAfter); r = { ...r, ...await call(j.proven ? j.api : j.url, { agent, timeout, fetcher }) }; }
        silent = r.kind === 'n' ? silent + 1 : 0;
        out.set(j.id, r);
        if (out.size % 500 === 0) log(`${out.size} of ${jobs.length}`);
      }
    }
  };
  await Promise.all(Array.from({ length: lanes }, lane));
  return out;
}
