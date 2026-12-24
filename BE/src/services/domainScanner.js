const crypto = require('crypto');
const { openPage, refusePrivate } = require('../lib/safeFetch');
const { calculateScore } = require('./scoring');

const allChecks = {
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

const NEEDS_PAGE = ['headers', 'heuristics'];

// These describe whoever registered the domain. On a platform such as vercel.app
// that is the platform, so an old age or a high rank would wrongly look like trust.
const ABOUT_THE_OWNER = {
  whois: { registrar: null, creationDate: null, updatedDate: null, expirationDate: null, nameServers: [], status: [], ageDays: null },
  dns: { usingCloudflareNS: false, mxRecords: [], spfRecord: null, dmarcRecord: null },
  trancoRank: { rank: 0, trustworthy: false }
};

/**
 * Runs every check at the same time, then works out the score
 */
const scanDomain = async ({ host, root, hostedOn }, { checks = allChecks, open = openPage, refuse = refusePrivate } = {}) => {
  await refuse(host);

  // Opened once and shared by the checks that read the page
  const page = open(host);
  page.catch(() => {});

  const run = (name) => {
    if (name in ABOUT_THE_OWNER) {
      if (!hostedOn) return checks[name].check(root);
      return { ...ABOUT_THE_OWNER[name], error: `This would describe ${hostedOn}, not this site` };
    }
    return NEEDS_PAGE.includes(name) ? checks[name].check(host, page) : checks[name].check(host);
  };

  const names = Object.keys(checks);
  const answers = await Promise.all(names.map(run));
  const results = Object.fromEntries(names.map((name, i) => [name, answers[i]]));

  const { safeBrowsing, phishTank, threatFeeds, ...rest } = results;
  return {
    id: crypto.randomBytes(12).toString('hex'),
    domain: host,
    hostedOn,
    ...calculateScore(results),
    ...rest,
    threatFeeds: { ...threatFeeds, phishTank: phishTank.phishTankFlagged },
    timestamps: { scannedAt: new Date().toISOString() }
  };
};

module.exports = { scanDomain };
