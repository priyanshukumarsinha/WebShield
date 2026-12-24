const { openPage, refusePrivate } = require('../lib/safeFetch');
const { calculateScore } = require('./scoring');

const checks = {
  safeBrowsing: require('./checks/safeBrowsing'),
  phishTank: require('./checks/phishTank'),
  whois: require('./checks/whois'),
  dns: require('./checks/dns'),
  tls: require('./checks/tls'),
  headers: require('./checks/headers'),
  network: require('./checks/network'),
  threatFeeds: require('./checks/threatFeeds'),
  heuristics: require('./checks/heuristics'),
  virusTotal: require('./checks/virusTotal'),
  trancoRank: require('./checks/trancoRank')
};

/**
 * Runs every check at the same time, then works out the score
 */
const scanDomain = async (domain) => {
  await refusePrivate(domain);

  // Opened once and shared by the checks that read the page
  const page = openPage(domain);
  page.catch(() => {});
  const needsPage = ['headers', 'heuristics'];

  const names = Object.keys(checks);
  const answers = await Promise.all(
    names.map((name) => (needsPage.includes(name) ? checks[name].check(domain, page) : checks[name].check(domain)))
  );
  const results = Object.fromEntries(names.map((name, i) => [name, answers[i]]));

  const { safeBrowsing, phishTank, threatFeeds, ...rest } = results;
  return {
    domain,
    ...calculateScore(results),
    ...rest,
    threatFeeds: { ...threatFeeds, phishTank: phishTank.phishTankFlagged },
    timestamps: { scannedAt: new Date().toISOString() }
  };
};

module.exports = { scanDomain };
