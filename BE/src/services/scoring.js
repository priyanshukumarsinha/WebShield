const NAMES = {
  safeBrowsing: 'Google Safe Browsing',
  phishTank: 'Phishing list',
  whois: 'Domain age',
  dns: 'DNS records',
  tls: 'Certificate',
  headers: 'Security headers',
  network: 'Server address',
  threatFeeds: 'Threat lists',
  heuristics: 'Page content',
  virusTotal: 'VirusTotal',
  trancoRank: 'Popularity'
};

/**
 * Turns the results into a score from 0 to 100, with a reason for every point.
 * A check that failed adds no points and is listed in notChecked, because
 * "we could not look" is different from both "safe" and "dangerous".
 */
const calculateScore = (results) => {
  const contributions = [];
  const add = (when, feature, description, weight) => {
    if (when) contributions.push({ feature, description, weight });
  };
  const worked = (name) => !results[name].error;
  const { safeBrowsing, phishTank, whois, dns, tls, headers, network, threatFeeds, heuristics, virusTotal } = results;

  // Someone has already reported it
  add(safeBrowsing.safeBrowsingFlagged, 'Google Safe Browsing', 'Domain flagged by Google Safe Browsing', 50);
  add(phishTank.phishTankFlagged, 'Phishing list', 'Domain is on a public phishing list', 40);
  add(threatFeeds.openPhish === true, 'OpenPhish', 'A page on this address is on the OpenPhish list', 40);
  add(threatFeeds.urlHaus === true, 'URLhaus', 'A page on this address is on the URLhaus malware list', 40);
  add(virusTotal.enginesFlagged > 0, 'VirusTotal Detection',
    `Flagged by ${virusTotal.enginesFlagged} security engines`, virusTotal.enginesFlagged > 2 ? 40 : 15);
  add(network.rblBlacklisted === true, 'IP Blacklisted', 'Server address is on the Spamhaus blacklist', 20);

  // Signs on the site itself
  add(worked('whois') && whois.ageDays !== null && whois.ageDays < 60,
    'Domain Age', `Recently created domain (${whois.ageDays} days)`, 20);
  add(worked('tls') && tls.daysToExpiry !== null && tls.daysToExpiry < 7,
    'SSL Expiry', `Certificate has expired or expires soon (${tls.daysToExpiry} days left)`, 15);
  add(worked('tls') && tls.trusted === false && tls.daysToExpiry >= 7,
    'Untrusted Certificate', 'Browsers do not trust this certificate for this address', 20);
  if (worked('heuristics')) {
    add(heuristics.servedOverHttps === false,
      'No HTTPS', 'The site opens without encryption, so others can read what you type', 15);
    add(heuristics.jsObfuscationScore > 0.5,
      'JS Obfuscation', `Scripts look deliberately hidden (${heuristics.jsObfuscationScore})`, 15);
    add(heuristics.redirectChainLength > 3,
      'Redirect Chain', `Long redirect chain (${heuristics.redirectChainLength} redirects)`, 10);
    add(heuristics.externalFormDestinations > 0,
      'External Forms', `Forms send data to ${heuristics.externalFormDestinations} other domain(s)`, 15);
  }

  // Weak set-up. Common on honest sites, so worth only a little
  if (worked('dns')) {
    add(!dns.spfRecord, 'Missing SPF', 'Domain missing SPF record', 3);
    add(!dns.dmarcRecord, 'Missing DMARC', 'Domain missing DMARC record', 3);
  }
  if (worked('headers')) {
    add(!headers.hsts, 'Missing HSTS', 'Site missing HTTP Strict Transport Security header', 3);
    add(!headers.csp, 'Missing CSP', 'Site missing Content Security Policy header', 3);
    add(!headers.xFrameOptions, 'Missing X-Frame-Options', 'Site missing X-Frame-Options header', 2);
  }

  const total = contributions.reduce((sum, item) => sum + item.weight, 0);
  return {
    maliciousScore: Math.min(100, total),
    contributions,
    notChecked: Object.keys(NAMES).filter((name) => !worked(name)).map((name) => NAMES[name])
  };
};

module.exports = { calculateScore };
