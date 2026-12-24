const axios = require('axios');

const download = (domain, key) =>
  axios.get(`https://www.virustotal.com/api/v3/domains/${domain}`, { headers: { 'x-apikey': key }, timeout: 8000 });

/**
 * Reads VirusTotal's latest finished report for the domain
 */
const check = async (domain, open = download, key = process.env.VIRUSTOTAL_API_KEY) => {
  if (!key) return { enginesFlagged: 0, engines: [], error: 'API key not configured' };
  try {
    const { data } = await open(domain, key);
    const results = data.data.attributes.last_analysis_results || {};
    const engines = Object.keys(results).filter((name) => ['malicious', 'suspicious'].includes(results[name].category));
    return { enginesFlagged: engines.length, engines };
  } catch (error) {
    return { enginesFlagged: 0, engines: [], error: `API Error: ${error.message}` };
  }
};

module.exports = { check };
