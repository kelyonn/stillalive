import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, step, ourFault, dayMark, DAY, HOUR } from '../scripts/rules.mjs';
const T = Date.parse('2027-01-01T00:00Z'), ok = { code: 200, ms: 300 }, no = { code: 0, ms: 10000 };
const run = (s, r, n, every = 6 * HOUR, from = T) => { for (let i = 0; i < n; i++) if (s.due <= from + i * every) s = step(s, r, from + i * every); return s; };

test('one failure is only a missed call', () => { const s = step(run(fresh(), ok, 5), no, T + 2 * DAY); assert.equal(s.s, 'missed'); });
test('a day of failures is down, two weeks is dead, one answer brings it back', () => {
  let s = run(fresh(), ok, 5);
  s = run(s, no, 4, 6 * HOUR, T + 2 * DAY); assert.equal(s.s, 'missed');
  s = step(s, no, T + 3 * DAY); assert.equal(s.s, 'down');
  s = run(s, no, 60, 6 * HOUR, T + 3 * DAY + 6 * HOUR); assert.equal(s.s, 'dead'); assert.ok(s.due > T + 17 * DAY);
  assert.equal(step(s, ok, T + 30 * DAY).s, 'up');
});
test('two failures a month apart, with no rounds between, are not a death', () => {
  let s = step(run(fresh(), ok, 3), no, T + 2 * DAY); s = step(s, no, T + 32 * DAY); assert.equal(s.s, 'missed');
});
test('refusing a visitor still counts as alive', () => { for (const code of [401, 403, 429]) assert.equal(step(fresh(), { code, ms: 80 }, T).s, 'up'); });
test('429 waits a day', () => assert.equal(step(fresh(), { code: 429, ms: 80 }, T).due, T + DAY));
test('slow needs three crawls in a row against its own usual', () => {
  let s = run(fresh(), ok, 4); const crawl = { code: 200, ms: 4000 };
  s = step(s, crawl, T); s = step(s, crawl, T); assert.equal(s.s, 'up'); s = step(s, crawl, T); assert.equal(s.s, 'slow'); assert.equal(step(s, ok, T).s, 'up');
  let heavy = run(fresh(), { code: 200, ms: 3500 }, 9); assert.equal(heavy.s, 'up', 'always taking 3.5s is its normal pace');
});
test('a round where a quarter of healthy APIs fail is thrown away', () => {
  const before = new Map(Array.from({ length: 40 }, (_, i) => [i, { ...fresh(), s: 'up' }])), res = n => new Map([...before.keys()].map(i => [i, i < n ? no : ok]));
  assert.equal(ourFault(before, res(4)), false); assert.equal(ourFault(before, res(20)), true);
});
test('a day in one mark', () => { assert.deepEqual([dayMark(''), dayMark(undefined), dayMark('1111'), dayMark('1012'), dayMark('000'), dayMark('22'), dayMark('1s11')], ['-', '-', '1', '~', '0', '2', 's']); });
