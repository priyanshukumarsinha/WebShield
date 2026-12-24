const { createFeed } = require('../../lib/feed');

const feed = createFeed('https://raw.githubusercontent.com/mitchellkrogza/Phishing.Database/master/phishing-domains-ACTIVE.txt');

/**
 * Checks the domain against the public Phishing.Database list
 */
const check = async (domain) => {
  const found = await feed.has(domain);
  return {
    phishTankFlagged: found === true,
    lastUpdate: feed.lastUpdate(),
    ...(found === null && { error: 'The phishing list could not be read' })
  };
};

module.exports = { check };
