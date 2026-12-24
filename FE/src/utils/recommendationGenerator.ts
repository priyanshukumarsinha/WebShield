import type { Contribution, Recommendation } from '../types';

// How an owner can fix each point. Points without a fix here, such as the age of a domain, are left out.
const FIXES: Record<string, Recommendation> = {
  'SSL Expiry': { issue: 'Certificate has expired or expires soon', action: 'Renew the certificate and turn on automatic renewal.' },
  'Untrusted Certificate': { issue: 'Browsers do not trust the certificate', action: 'Get a certificate for this exact address, such as a free one from Let\'s Encrypt.' },
  'No HTTPS': { issue: 'The site opens without encryption', action: 'Add a certificate and send visitors from http to https.' },
  'Missing SPF': { issue: 'No SPF record', action: 'Add an SPF record that lists who may send email for the domain.' },
  'Missing DMARC': { issue: 'No DMARC record', action: 'Add a DMARC record, so faked email from the domain can be refused.' },
  'Missing HSTS': { issue: 'No HSTS header', action: 'Add the Strict-Transport-Security header, so browsers always use https.' },
  'Missing CSP': { issue: 'No Content Security Policy', action: 'Add a Content-Security-Policy header to limit which scripts can run.' },
  'Missing X-Frame-Options': { issue: 'No X-Frame-Options header', action: 'Add the X-Frame-Options header, so other sites cannot show yours inside a frame.' },
  'Redirect Chain': { issue: 'Long redirect chain', action: 'Send visitors to the final page in one or two steps.' },
  'IP Blacklisted': { issue: 'Server address is on a blacklist', action: 'Look the address up on Spamhaus, fix the cause and ask for removal.' }
};

export const generateRecommendations = (contributions: Contribution[]): Recommendation[] =>
  contributions.flatMap(({ feature }) => FIXES[feature] ?? []);
