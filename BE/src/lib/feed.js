const axios = require('axios');

const HOUR = 60 * 60 * 1000;

// Reads host names from a list of domains, web addresses or a hosts file
const readHosts = (text) => {
  const hosts = new Set();
  for (const line of String(text).split('\n')) {
    const entry = line.replace(/#.*/, '').trim().split(/\s+/).pop();
    if (!entry) continue;
    const host = entry.replace(/^[a-z]+:\/\//i, '').split(/[/:?]/)[0].toLowerCase().replace(/^www\./, '');
    if (host.includes('.')) hosts.add(host);
  }
  return hosts;
};

// A public list, downloaded on first use and again after an hour.
// has() gives true, false, or null when the list could not be read.
const createFeed = (address, download = (url) => axios.get(url, { timeout: 30000, responseType: 'text' })) => {
  let hosts = null;
  let updated = 0;
  let loading = null;

  const load = async () => {
    try {
      const fresh = readHosts((await download(address)).data);
      if (fresh.size > 0) {
        hosts = fresh;
        updated = Date.now();
      }
    } catch (error) {
      console.error(`Could not read ${address}: ${error.message}`);
    } finally {
      loading = null;
    }
  };

  return {
    async has(domain) {
      if (!hosts || Date.now() - updated > HOUR) {
        loading = loading || load();
        // an old list is still useful while a new one downloads
        if (!hosts) await loading;
      }
      return hosts ? hosts.has(domain.toLowerCase().replace(/^www\./, '')) : null;
    },
    lastUpdate: () => (updated ? new Date(updated).toISOString() : null)
  };
};

module.exports = { createFeed, readHosts };
