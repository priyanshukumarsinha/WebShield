// Starts the API with stand-in checks, so a load test never touches a real website
// or an outside service. Use it only on your own computer: node scripts/loadServer.js 1000
// The number is how many milliseconds each check takes.
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const { createController } = require('../src/controllers/scoreController');
const { scanDomain } = require('../src/services/domainScanner');
const { createRecentScans } = require('../src/services/recentScans');
const { createReports } = require('../src/services/reports');

const wait = Number(process.argv[2]) || 0;

const answers = {
  safeBrowsing: { safeBrowsingFlagged: false },
  phishTank: { phishTankFlagged: false },
  tls: { daysToExpiry: 60, trusted: true },
  headers: { hsts: true, csp: false, xFrameOptions: false },
  network: { rblBlacklisted: false },
  threatFeeds: { openPhish: false, urlHaus: false },
  heuristics: { servedOverHttps: true, jsObfuscationScore: 0, redirectChainLength: 0, externalFormDestinations: 0 },
  virusTotal: { enginesFlagged: 0 },
  whois: { ageDays: 4000 },
  dns: { spfRecord: 'x', dmarcRecord: 'x' },
  trancoRank: { rank: 0, trustworthy: false }
};
const checks = Object.fromEntries(Object.entries(answers).map(([name, answer]) => [name, {
  check: () => new Promise((resolve) => setTimeout(resolve, wait, answer))
}]));
const scan = (site) => scanDomain(site, { checks, open: async () => ({}), refuse: async () => {} });

process.env.TRUST_PROXY = '1'; // lets the test tool play many visitors with X-Forwarded-For
createApp(createController({
  scans: createRecentScans(scan),
  reports: createReports(path.join(os.tmpdir(), 'webshield-load-test'))
})).listen(3000, '127.0.0.1', () => console.log('Stand-in API on http://127.0.0.1:3000'));
