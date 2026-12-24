const axios = require('axios');

const download = (domain) => axios.get(`https://tranco-list.eu/api/ranks/domain/${domain}`, { timeout: 8000 });

/**
 * Finds the domain's place in the Tranco list of popular sites.
 * A rank of 0 means it is not in the list, which is normal for small sites.
 */
const check = async (domain, open = download) => {
  try {
    const { data } = await open(domain);
    const rank = data.ranks && data.ranks.length > 0 ? data.ranks[0].rank : 0;
    return { rank, trustworthy: rank > 0 && rank <= 100000 };
  } catch (error) {
    return { rank: 0, trustworthy: false, error: `Tranco could not be read: ${error.message}` };
  }
};

module.exports = { check };
