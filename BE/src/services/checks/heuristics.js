const cheerio = require('cheerio');
const tldts = require('tldts');

// a.vercel.app and b.vercel.app belong to different people
const getDomain = (url) => tldts.getDomain(url, { allowPrivateDomains: true });

// Each sign is common in hidden scripts and rare in ordinary ones
const SIGNS = [
  { pattern: /\beval\s*\(/, weight: 0.3 },
  { pattern: /\b(atob|unescape)\s*\(/, weight: 0.2 },
  { pattern: /String\.fromCharCode/, weight: 0.2 },
  { pattern: /(\b_0x[a-f0-9]{4,}\b[\s\S]*){5}/i, weight: 0.4 },
  { pattern: /(\\x[0-9a-f]{2}){20}/i, weight: 0.3 },
  { pattern: /['"][A-Za-z0-9+/=]{500,}['"]/, weight: 0.2 }
];

const scoreScripts = (scripts) => {
  const highest = Math.max(
    0,
    ...scripts.map((code) => SIGNS.reduce((sum, { pattern, weight }) => sum + (pattern.test(code) ? weight : 0), 0))
  );
  return Math.min(1, Math.round(highest * 100) / 100);
};

/**
 * Looks for warning signs in the page itself
 */
const check = async (domain, page) => {
  try {
    const { url, redirects, html } = await page;
    const $ = cheerio.load(html);
    const scripts = $('script:not([src])').map((_, el) => $(el).text()).get();
    const outside = new Set();
    $('form[action]').each((_, el) => {
      try {
        const target = getDomain(new URL($(el).attr('action'), url).href);
        if (target && target !== getDomain(url)) outside.add(target);
      } catch (error) {
        // an address that cannot be read goes nowhere
      }
    });
    return {
      servedOverHttps: url.startsWith('https:'),
      jsObfuscationScore: scoreScripts(scripts),
      redirectChainLength: redirects,
      externalFormDestinations: outside.size
    };
  } catch (error) {
    return {
      servedOverHttps: null,
      jsObfuscationScore: 0,
      redirectChainLength: 0,
      externalFormDestinations: 0,
      error: `The page could not be opened: ${error.message}`
    };
  }
};

module.exports = { check };
