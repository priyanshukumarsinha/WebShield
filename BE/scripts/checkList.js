// Scans a list of well-known sites and prints their scores, to look for false alarms.
// Run it on your own computer: node scripts/checkList.js [more sites]
require('dotenv').config();
const { readSite } = require('../src/middleware/validation');
const { scanDomain } = require('../src/services/domainScanner');

const KNOWN_GOOD = ['wikipedia.org', 'github.com', 'python.org', 'india.gov.in', 'irctc.co.in', 'dev.to', 'docs.google.com', 'react.dev'];

const main = async () => {
  const extra = process.argv.slice(2);
  for (const name of [...KNOWN_GOOD, ...extra]) {
    const site = readSite(name);
    if (!site) {
      console.log(`${name}: not a website address`);
      continue;
    }
    try {
      const { maliciousScore, contributions, notChecked } = await scanDomain(site);
      const alarm = KNOWN_GOOD.includes(name) && maliciousScore > 25 ? '  <- FALSE ALARM' : '';
      console.log(`${String(maliciousScore).padStart(3)}  ${name}${alarm}`);
      for (const { feature, weight } of contributions) console.log(`       +${weight} ${feature}`);
      if (notChecked.length) console.log(`       not checked: ${notChecked.join(', ')}`);
    } catch (error) {
      console.log(`  ?  ${name}: ${error.message}`);
    }
  }
};

main();
