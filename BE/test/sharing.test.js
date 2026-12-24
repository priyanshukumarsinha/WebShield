const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { createApp } = require('../src/app');
const { createController } = require('../src/controllers/scoreController');
const { readSite } = require('../src/middleware/validation');
const { scanDomain } = require('../src/services/domainScanner');
const { createRecentScans } = require('../src/services/recentScans');
const { createReports } = require('../src/services/reports');
const { calculateScore } = require('../src/services/scoring');

const DAY = 24 * 60 * 60 * 1000;
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'webshield-'));
const idOf = (letter) => letter.repeat(24);

test('the exact address is kept, and shared platforms are recognised', () => {
  assert.deepEqual(readSite(' https://www.Example.com/login?x=1 '), { host: 'example.com', root: 'example.com', hostedOn: null });
  assert.deepEqual(readSite('pay.shop.co.in'), { host: 'pay.shop.co.in', root: 'shop.co.in', hostedOn: null });
  assert.deepEqual(readSite('fake-bank.vercel.app'), { host: 'fake-bank.vercel.app', root: 'vercel.app', hostedOn: 'vercel.app' });
  for (const bad of [undefined, '', 'localhost', '127.0.0.1', '[::1]', 'x.example', ['a.com', 'b.com'], 'a'.repeat(3000)]) {
    assert.equal(readSite(bad), null, String(bad).slice(0, 20));
  }
});

test('a page on a platform is judged by itself, not by the platform', async () => {
  const asked = {};
  const answers = {
    safeBrowsing: { safeBrowsingFlagged: true }, phishTank: { phishTankFlagged: false }, tls: { daysToExpiry: 60, trusted: true },
    headers: { hsts: true, csp: true, xFrameOptions: true }, network: { rblBlacklisted: false },
    threatFeeds: { openPhish: false, urlHaus: false }, virusTotal: { enginesFlagged: 0 },
    heuristics: { servedOverHttps: true, jsObfuscationScore: 0, redirectChainLength: 0, externalFormDestinations: 0 },
    whois: { ageDays: 9000 }, dns: { spfRecord: 'x', dmarcRecord: 'x' }, trancoRank: { rank: 1, trustworthy: true }
  };
  const checks = Object.fromEntries(Object.keys(answers).map((name) => [name, {
    check: async (domain) => { asked[name] = domain; return answers[name]; }
  }]));
  const tools = { checks, open: async () => ({}), refuse: async () => {} };

  const hosted = await scanDomain(readSite('fake-bank.vercel.app'), tools);
  assert.equal(asked.safeBrowsing, 'fake-bank.vercel.app');
  assert.equal(asked.whois, undefined);
  assert.deepEqual([hosted.maliciousScore, hosted.trancoRank.trustworthy, hosted.whois.ageDays], [50, false, null]);
  assert.deepEqual(hosted.notChecked, ['Domain age', 'DNS records', 'Popularity']);

  await scanDomain(readSite('pay.shop.com'), tools);
  assert.deepEqual([asked.tls, asked.whois, asked.dns], ['pay.shop.com', 'shop.com', 'shop.com']);
});

test('no encryption and an untrusted certificate add points, once', () => {
  const base = { safeBrowsing: {}, phishTank: {}, whois: { ageDays: 900 }, dns: { spfRecord: 'x', dmarcRecord: 'x' },
    headers: { hsts: true, csp: true, xFrameOptions: true }, network: {}, threatFeeds: {}, virusTotal: {}, trancoRank: {} };
  const page = { servedOverHttps: true, jsObfuscationScore: 0, redirectChainLength: 0, externalFormDestinations: 0 };
  const score = (tls, heuristics) => calculateScore({ ...base, tls, heuristics }).contributions.map((c) => c.feature);
  assert.deepEqual(score({ daysToExpiry: 90, trusted: false }, page), ['Untrusted Certificate']);
  assert.deepEqual(score({ daysToExpiry: 0, trusted: false }, page), ['SSL Expiry']);
  assert.deepEqual(score({ error: 'refused', trusted: null }, { ...page, servedOverHttps: false }), ['No HTTPS']);
});

test('the same site is scanned once in ten minutes, and a failed scan is tried again', async () => {
  let time = 0;
  let count = 0;
  let fail = true;
  const scans = createRecentScans(async ({ host }) => {
    count++;
    if (fail) throw new Error('offline');
    return { id: `${host}-${count}` };
  }, { now: () => time, limit: 2 });

  await assert.rejects(scans.get({ host: 'a.com' }));
  fail = false;
  const [one, two] = await Promise.all([scans.get({ host: 'a.com' }), scans.get({ host: 'a.com' })]);
  assert.equal(one, two);
  assert.equal(count, 2);
  assert.equal(await scans.find(one.id), one);
  time = 11 * 60 * 1000;
  assert.equal(await scans.find(one.id), null);
  assert.notEqual((await scans.get({ host: 'a.com' })).id, one.id);
  await scans.get({ host: 'b.com' });
  await scans.get({ host: 'c.com' });
  assert.equal(await scans.find('a.com-3'), null); // only two are kept
});

test('reports last 30 days and only real report names are read', async () => {
  const dir = folder();
  let time = Date.now();
  const reports = createReports(path.join(dir, 'reports'), () => time);
  fs.writeFileSync(path.join(dir, 'secret.json'), '{"secret":true}');
  await reports.save({ id: idOf('a'), domain: 'a.com' });
  assert.equal((await reports.read(idOf('a'))).domain, 'a.com');
  for (const bad of ['../secret', idOf('b'), 'A'.repeat(24), '']) assert.equal(await reports.read(bad), null, bad);
  time += 31 * DAY;
  assert.equal(await reports.read(idOf('a')), null);
  await reports.save({ id: idOf('c'), domain: 'c.com' });
  assert.equal(fs.existsSync(path.join(dir, 'reports', `${idOf('a')}.json`)), false);
});

test('many people can share at the same time while old reports are deleted', async () => {
  const dir = folder();
  for (let i = 0; i < 1000; i++) fs.writeFileSync(path.join(dir, `${i}.json`), '{}');
  const reports = createReports(dir, () => Date.now() + 31 * DAY);
  await Promise.all(Array.from({ length: 20 }, async (_, i) => {
    await new Promise((resolve) => setTimeout(resolve, i)); // so that one looks at files while another deletes them
    await reports.save({ id: String(i).padStart(24, '0') });
  }));
  assert.equal(fs.existsSync(path.join(dir, '0.json')), false);
});

test('over the network: scan, share, open the report, and hit the limit', async (t) => {
  const quiet = console.error; console.error = () => {};
  const scan = async ({ host }) => {
    if (host === 'broken.com') throw new Error('secret detail');
    return { id: idOf('d'), domain: host, maliciousScore: 7 };
  };
  const controller = createController({ scans: createRecentScans(scan), reports: createReports(folder()) });
  const server = createApp(controller).listen(0);
  t.after(() => { server.close(); console.error = quiet; });
  const call = async (address, method = 'GET') => {
    const res = await fetch(`http://localhost:${server.address().port}${address}`, { method });
    return { status: res.status, body: await res.json() };
  };

  assert.equal((await call(`/reports/${idOf('d')}`, 'POST')).status, 404); // nothing was scanned yet
  assert.equal((await call('/score?domain=a.com')).body.maliciousScore, 7);
  assert.equal((await call(`/reports/${idOf('d')}`)).status, 404); // scanned, but not shared
  assert.equal((await call(`/reports/${idOf('d')}`, 'POST')).status, 201);
  assert.equal((await call(`/reports/${idOf('d')}`)).body.domain, 'a.com');
  assert.equal((await call('/score?domain=nonsense')).status, 400);
  const broken = await call('/score?domain=broken.com');
  assert.deepEqual([broken.status, JSON.stringify(broken.body).includes('secret detail')], [500, false]);

  const rest = await Promise.all(Array.from({ length: 8 }, () => call('/score?domain=a.com')));
  assert.equal(rest.filter(({ status }) => status === 429).length, 1); // the 11th in a minute
});
