const { parse } = require('tldts');

/**
 * Reads a domain or a full web address and works out what to scan:
 * - host: the exact address, because phishing pages often sit on a subdomain
 * - root: the domain someone registered, which has the age and the records
 * - hostedOn: the platform, when anyone can get an address there, such as vercel.app
 */
const readSite = (input) => {
  if (typeof input !== 'string' || input.length > 2000) return null;
  const { hostname, domain, isIcann } = parse(input.trim().toLowerCase());
  if (!domain || !isIcann) return null;

  const host = hostname.replace(/^www\./, '');
  const shared = parse(host, { allowPrivateDomains: true });
  return { host, root: domain, hostedOn: shared.isPrivate ? shared.publicSuffix : null };
};

/**
 * Middleware to validate domain parameter
 */
const validateDomain = (req, res, next) => {
  const site = readSite(req.query.domain);
  if (!site) {
    return res.status(400).json({
      error: { message: 'Enter a website address, such as example.com' }
    });
  }
  req.site = site;
  next();
};

module.exports = { validateDomain, readSite };
