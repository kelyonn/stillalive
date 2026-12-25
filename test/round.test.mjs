// Real rounds against a small server on this machine, with the clock moved by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { round } from '../scripts/round.mjs';
import { STATES } from '../scripts/build.mjs';
import { DAY, HOUR } from '../scripts/rules.mjs';

test('rounds, new entries, a death, a comeback and an old link joining', async () => {
  const mode = { bad: 500, lost: 404 }, hits = {}, seen = new Set(); let extra = '', shrink = false;
  const srv = http.createServer((q, r) => {
    const n = q.url.split('/')[1]; hits[n] = (hits[n] || 0) + 1; seen.add(q.headers['user-agent']);
    const base = `http://127.0.0.1:${srv.address().port}`, row = (x, a = 'No') => `| [${x}](${base}/${x}) | About ${x} | ${a} | Yes | Yes |\n`;
    if (n === 'list') return r.end('### Things\n' + (shrink ? row('up1') : ['up1', 'up2', 'bad', 'lost', 'drop'].map(x => row(x)).join('') + row('locked', '`apiKey`') + extra));
    if (n === 'old') return r.end('### Things\n' + row('up1') + row('oldgood') + row('oldbad'));
    if (n === 'drop') return q.socket.destroy();
    r.statusCode = n === 'locked' ? 401 : n === 'oldbad' ? 404 : mode[n] || 200; r.end('{}');
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`, dir = mkdtempSync(join(tmpdir(), 'book-')), site = join(dir, 'site'); mkdirSync(site);
  writeFileSync(join(dir, 'endpoints.json'), JSON.stringify({ [`${base}/up2`]: `${base}/realup2`, [`${base}/up1`]: `${base}/bad` }));
  let now = Date.parse('2027-01-30T01:00Z');
  const go = (h = 6) => { now += h * HOUR; return round({ dir, site, now, lists: { t: `${base}/list` }, old: `${base}/old`, log: () => {}, call: { gap: 1, retryAfter: 1, agent: 'phone-book-test', parse: { anyHost: true } } }); };
  const page = () => JSON.parse(readFileSync(join(site, 'data.json'))), look = n => page().apis.find(a => a[0] === n), is = n => STATES[look(n)[6]];
  try {
    await go(); assert.deepEqual(['up1', 'locked', 'bad', 'lost', 'drop'].map(is), ['up', 'refused', 'missed', 'missed', 'missed']);
    assert.equal(look('up2')[12], 1, 'its real address answered, so that is what gets called'); assert.equal(look('up1')[12], 0, 'a wrong address falls back to the listed page');
    assert.equal(look('oldgood'), undefined, 'old links stay out until they prove themselves'); assert.deepEqual([...seen].sort(), ['node', 'phone-book-test']);
    await go(); await go(); assert.equal(is('oldgood'), 'up'); assert.equal(look('oldbad'), undefined);
    await go(); await go(); assert.equal(is('bad'), 'down');
    extra = `| [new](${base}/new) | Just added | No | Yes | Yes |\n`;
    while (now < Date.parse('2027-02-14T01:00Z')) await go();
    assert.equal(is('new'), 'up'); assert.equal(is('bad'), 'dead'); assert.equal(is('up1'), 'up');
    const h = look('bad')[9]; assert.ok(/^0{14,}-*$/.test(h), `history runs across the month: ${h}`);
    const before = hits.bad; await go(); await go(); assert.ok(hits.bad - before <= 4, 'the dead are left alone for a week, bar the one call made for up1');
    shrink = true; await go(24); assert.equal(page().apis.length, 8, 'a list that suddenly shrinks changes nothing'); shrink = false;
    mode.bad = 200; await go(24 * 8); assert.equal(is('bad'), 'up', 'and it can come back');
  } finally { srv.close(); srv.closeAllConnections(); }
});
