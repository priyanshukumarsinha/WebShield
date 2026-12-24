const dnsPromises = require('dns').promises;

const reverse = (ip) => ip.split('.').reverse().join('.');

// Team Cymru publishes who runs each network through DNS
const findNetwork = async (ip, dns) => {
  const [answer] = await dns.resolveTxt(`${reverse(ip)}.origin.asn.cymru.com`);
  const [numbers, , country] = answer.join('').split('|').map((part) => part.trim());
  const asn = numbers.split(' ')[0];
  const [details] = await dns.resolveTxt(`AS${asn}.asn.cymru.com`);
  return { asn: `AS${asn}`, asName: details.join('').split('|').pop().trim(), country };
};

// Spamhaus answers 127.0.0.2 to 127.0.0.9 for bad addresses. 127.255.255.x means it refused
// to answer, and other answers describe home connections, so neither counts as listed.
const findListing = async (ip, dns) => {
  try {
    const answers = await dns.resolve4(`${reverse(ip)}.zen.spamhaus.org`);
    if (answers.some((a) => a.startsWith('127.255.255.'))) return null;
    return answers.some((a) => /^127\.0\.0\.[2-9]$/.test(a));
  } catch (error) {
    return error.code === 'ENOTFOUND' ? false : null;
  }
};

/**
 * Finds the server's address, who runs its network, and whether it is on a blacklist
 */
const check = async (domain, dns = dnsPromises) => {
  const unknown = { ipAddress: null, asn: null, asName: null, country: null, rblBlacklisted: null };
  try {
    const [ipAddress] = await dns.resolve4(domain);
    const [network, rblBlacklisted] = await Promise.all([
      findNetwork(ipAddress, dns).catch(() => ({})),
      findListing(ipAddress, dns)
    ]);
    return { ...unknown, ipAddress, ...network, rblBlacklisted };
  } catch (error) {
    return { ...unknown, error: `The address could not be found: ${error.message}` };
  }
};

module.exports = { check };
