// What a check means, and when a run of failures becomes "down" or "dead".
// Everything here is plain functions, so the tests can walk through weeks in a moment.

export const HOUR = 3600e3, DAY = 24 * HOUR;
export const SLOW_MS = 2000;       // slower than this, and
export const SLOW_TIMES = 3;       // this many times its own usual, and
export const SLOW_RUN = 3;         // this many checks in a row
export const DOWN_AFTER = DAY, DOWN_FAILS = 3;
export const DEAD_AFTER = 14 * DAY, DEAD_FAILS = 6;

/** Turn an HTTP status into one letter.
 * o answered, r answered but refused us, g page gone, b server broke, n no answer */
export function kindOf(code) {
  if (!code) return 'n';
  if (code === 404 || code === 410) return 'g';
  if (code >= 500) return 'b';
  if (code >= 400) return 'r';
  return 'o';
}
export const alive = k => k === 'o' || k === 'r';

export const fresh = () => ({ s: 'new', since: 0, fails: 0, ms: 0, run: 0, k: '', code: 0, due: 0, proven: 0 });

/** Next state after one check. `now` is milliseconds. Checks that never ran don't come here. */
export function step(st, { code = 0, ms = 0, kind }, now) {
  const n = { ...st, k: kind ?? kindOf(code), code: code || 0, due: 0 };
  if (alive(n.k)) {
    n.since = 0; n.fails = 0;
    const crawl = ms > SLOW_MS && n.ms > 0 && ms > SLOW_TIMES * n.ms;
    n.run = crawl ? Math.min(st.run + 1, 9) : 0;
    n.s = n.run >= SLOW_RUN ? 'slow' : 'up';
    // its own usual moves slowly, and not while it crawls
    if (ms && !crawl) { const u = n.ms ? n.ms * 0.9 + ms * 0.1 : ms; if (!n.ms || Math.abs(u - n.ms) > n.ms * 0.08) n.ms = Math.max(1, Math.round(u)); }
    if (code === 429) n.due = now + DAY; // asked us to slow down
  } else {
    n.run = 0;
    if (!n.since) n.since = now;
    n.fails = Math.min(st.fails + 1, 99);
    const t = now - n.since;
    n.s = st.s === 'dead' || (t >= DEAD_AFTER && n.fails >= DEAD_FAILS) ? 'dead' : t >= DOWN_AFTER && n.fails >= DOWN_FAILS ? 'down' : 'missed';
    if (n.s === 'dead') n.due = now + 7 * DAY - 2 * HOUR;
  }
  return n;
}

/** If a big share of the APIs that were fine all fail at once, the trouble is on our side. */
export function ourFault(before, results) {
  let was = 0, lost = 0;
  for (const [id, r] of results) {
    const s = before.get(id)?.s;
    if (s === 'up' || s === 'slow') { was++; if (!alive(r.kind ?? kindOf(r.code))) lost++; }
  }
  return was >= 20 && lost / was > 0.25;
}

/** A day's checks in one letter: 1 fine, 2 refused, s slow, ~ some failed, 0 all failed, - none. */
export function dayMark(marks) {
  if (!marks) return '-';
  const bad = [...marks].filter(c => c === '0').length;
  if (bad === marks.length) return '0';
  if (bad) return '~';
  if (marks.includes('s')) return 's';
  return marks.includes('1') ? '1' : '2';
}
export const markOf = st => !alive(st.k) ? '0' : st.s === 'slow' ? 's' : st.k === 'r' ? '2' : '1';
