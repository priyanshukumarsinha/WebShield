const { createFeed } = require('../../lib/feed');

const feeds = {
  openPhish: createFeed('https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt'),
  urlHaus: createFeed('https://urlhaus.abuse.ch/downloads/hostfile/')
};

/**
 * Checks the domain against OpenPhish and URLhaus.
 * A list that could not be read gives null, not "safe".
 */
const check = async (domain, sources = feeds) => {
  const [openPhish, urlHaus] = await Promise.all([sources.openPhish.has(domain), sources.urlHaus.has(domain)]);
  const missing = [openPhish === null && 'OpenPhish', urlHaus === null && 'URLhaus'].filter(Boolean);
  return {
    openPhish,
    urlHaus,
    ...(missing.length > 0 && { error: `Could not read: ${missing.join(', ')}` })
  };
};

module.exports = { check };
