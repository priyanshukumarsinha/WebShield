const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const { isPublicAddress, get, openPage, refusePrivate } = require('../src/lib/safeFetch');
const { createFeed, readHosts } = require('../src/lib/feed');
const { calculateScore } = require('../src/services/scoring');
const load = (name) => require(`../src/services/checks/${name}`).check;

test('private and internal addresses are refused', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1',
    '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', 'nonsense']) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111']) {
    assert.equal(isPublicAddress(ip), true, ip);
  }
});

test('the scanner cannot reach this computer, by name, by address or through a redirect', async () => {
  let reached = false;
  const server = http.createServer((req, res) => { reached = true; res.end('secret'); });
  await new Promise((done) => server.listen(0, done));
  await assert.rejects(refusePrivate('localhost'), { statusCode: 400 });
  await assert.rejects(get('http://localhost/'), /private address/);
  await assert.rejects(get('http://127.0.0.1/'), /private address/);
  await assert.rejects(get('http://[::1]/'), /private address/);
  await assert.rejects(get(`http://example.com:${server.address().port}/`), /normal web addresses/);
  const redirect = async (url) =>
    url.includes('169.254') ? get(url) : { status: 302, headers: { location: 'http://169.254.169.254/latest/' } };
  await assert.rejects(openPage('example.com', redirect), /private address/);
  server.close();
  assert.equal(reached, false);
});

test('redirects are followed and counted', async () => {
  const site = {
    'https://a.com/': { status: 301, headers: { location: 'https://www.a.com/' } },
    'https://www.a.com/': { status: 302, headers: { location: '/home' } },
    'https://www.a.com/home': { status: 200, headers: {}, data: '<p>Hi</p>' }
  };
  const page = await openPage('a.com', async (url) => site[url]);
  assert.deepEqual([page.redirects, page.url, page.html], [2, 'https://www.a.com/home', '<p>Hi</p>']);
  await assert.rejects(openPage('b.com', async () => ({ status: 302, headers: { location: '/' } })), /Too many/);
});

test('page content is read for real', async () => {
  const look = (html) => load('heuristics')('shop.com', { url: 'https://shop.com/', redirects: 0, html });
  const clean = await look('<form action="/pay"></form><form action="https://pay.shop.com/x"></form><script>console.log("hi")</script>');
  assert.deepEqual(clean, { servedOverHttps: true, jsObfuscationScore: 0, redirectChainLength: 0, externalFormDestinations: 0 });
  const bad = await look('<form action="https://evil.net/x"></form><script>eval(atob("eA==")); String.fromCharCode(1)</script>');
  assert.equal(bad.externalFormDestinations, 1);
  assert.ok(bad.jsObfuscationScore > 0.5);
  assert.ok((await load('heuristics')('shop.com', Promise.reject(new Error('offline')))).error);
});

test('lists are read, reused, and unknown when they fail', async () => {
  assert.deepEqual([...readHosts('# note\nhttps://bad.com/login?x=1\n127.0.0.1\twww.worse.net\nplain.org\n\n')],
    ['bad.com', 'worse.net', 'plain.org']);
  let downloads = 0;
  const feed = createFeed('list', async () => { downloads++; return { data: 'bad.com\n' }; });
  assert.deepEqual(await Promise.all([feed.has('bad.com'), feed.has('www.BAD.com'), feed.has('good.com')]), [true, true, false]);
  assert.equal(downloads, 1);
  const quiet = console.error; console.error = () => {};
  const broken = createFeed('list', async () => { throw new Error('offline'); });
  assert.equal(await broken.has('bad.com'), null);
  console.error = quiet;
  const answer = await load('threatFeeds')('bad.com', { openPhish: feed, urlHaus: broken });
  assert.deepEqual(answer, { openPhish: true, urlHaus: null, error: 'Could not read: URLhaus' });
});

test('network owner and blacklist come from DNS', async () => {
  const dns = (listing) => ({
    resolveTxt: async (name) => (name.startsWith('AS') ? [['13335 | US | arin | 2010 | CLOUDFLARENET, US']] : [['13335 | 1.1.1.0/24 | AU | apnic | 2011']]),
    resolve4: async (name) => (name.endsWith('spamhaus.org') ? listing() : ['1.1.1.1'])
  });
  const listed = async (answer) => (await load('network')('one.com', dns(answer))).rblBlacklisted;
  const result = await load('network')('one.com', dns(() => ['127.0.0.2']));
  assert.deepEqual(result, { ipAddress: '1.1.1.1', asn: 'AS13335', asName: 'CLOUDFLARENET, US', country: 'AU', rblBlacklisted: true });
  assert.equal(await listed(() => { throw Object.assign(new Error('no'), { code: 'ENOTFOUND' }); }), false);
  assert.equal(await listed(() => ['127.255.255.254']), null);
  assert.equal(await listed(() => ['127.0.0.10']), false);
});

test('popularity and VirusTotal reports are read correctly', async () => {
  assert.deepEqual(await load('trancoRank')('a.com', async () => ({ data: { ranks: [{ rank: 42 }] } })), { rank: 42, trustworthy: true });
  assert.deepEqual(await load('trancoRank')('a.com', async () => ({ data: { ranks: [] } })), { rank: 0, trustworthy: false });
  const report = { data: { data: { attributes: { last_analysis_results: { A: { category: 'malicious' }, B: { category: 'harmless' } } } } } };
  assert.deepEqual(await load('virusTotal')('a.com', async () => report, 'test'), { enginesFlagged: 1, engines: ['A'] });
  assert.ok((await load('virusTotal')('a.com', async () => report, '')).error);
});

const safeSite = () => ({
  safeBrowsing: { safeBrowsingFlagged: false }, phishTank: { phishTankFlagged: false },
  whois: { ageDays: 4000 }, dns: { spfRecord: 'v=spf1', dmarcRecord: 'v=DMARC1', usingCloudflareNS: true },
  tls: { daysToExpiry: 60, trusted: true }, headers: { hsts: true, csp: true, xFrameOptions: true },
  network: { rblBlacklisted: false }, threatFeeds: { openPhish: false, urlHaus: false },
  heuristics: { servedOverHttps: true, jsObfuscationScore: 0, redirectChainLength: 1, externalFormDestinations: 0 },
  virusTotal: { enginesFlagged: 0 }, trancoRank: { rank: 0 }
});

test('a safe site scores 0, even on Cloudflare and with no rank', () => {
  assert.deepEqual(calculateScore(safeSite()), { maliciousScore: 0, contributions: [], notChecked: [] });
});

test('the same results always give the same score', () => {
  const site = { ...safeSite(), whois: { ageDays: 5 }, network: { rblBlacklisted: true } };
  const scores = new Set(Array.from({ length: 50 }, () => calculateScore(site).maliciousScore));
  assert.deepEqual([...scores], [40]);
});

test('a failed check adds no points and is reported', () => {
  const site = {
    ...safeSite(),
    whois: { ageDays: null, error: 'x' },
    headers: { hsts: false, csp: false, xFrameOptions: false, error: 'x' }
  };
  const result = calculateScore(site);
  assert.equal(result.maliciousScore, 0);
  assert.deepEqual(result.notChecked, ['Domain age', 'Security headers']);
});

test('the score never goes above 100', () => {
  const site = {
    ...safeSite(), safeBrowsing: { safeBrowsingFlagged: true }, phishTank: { phishTankFlagged: true },
    threatFeeds: { openPhish: true, urlHaus: true }, virusTotal: { enginesFlagged: 9 }
  };
  assert.equal(calculateScore(site).maliciousScore, 100);
});
