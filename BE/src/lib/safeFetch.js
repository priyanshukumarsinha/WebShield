const axios = require('axios');
const dns = require('dns');
const http = require('http');
const https = require('https');
const net = require('net');

// The scanner opens addresses chosen by strangers. Without these rules it could
// be pointed at private machines, such as a cloud server's own settings page.
const privateRanges = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]
].forEach(([start, size]) => privateRanges.addSubnet(start, size, 'ipv4'));
[
  ['::', 127], ['64:ff9b::', 96], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]
].forEach(([start, size]) => privateRanges.addSubnet(start, size, 'ipv6'));

const isPublicAddress = (address) => {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  const ip = mapped ? mapped[1] : address;
  const version = net.isIP(ip);
  if (!version || (version === 6 && /^::ffff:/i.test(ip))) return false;
  return !privateRanges.check(ip, version === 4 ? 'ipv4' : 'ipv6');
};

class PrivateAddressError extends Error {
  constructor(host) {
    super(`${host} is a private address and cannot be scanned`);
    this.statusCode = 400;
  }
}

// Used for the connection itself, so the address that is checked is the one that is used
const safeLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.every(({ address }) => isPublicAddress(address))) {
      return callback(new PrivateAddressError(hostname));
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

const agents = {
  httpAgent: new http.Agent({ lookup: safeLookup }),
  httpsAgent: new https.Agent({ lookup: safeLookup })
};

// Opens one address, without following redirects
const get = async (address) => {
  const url = new URL(address);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!['http:', 'https:'].includes(url.protocol) || !['', '80', '443'].includes(url.port)) {
    throw new Error('Only normal web addresses can be opened');
  }
  if (net.isIP(host) && !isPublicAddress(host)) throw new PrivateAddressError(host);

  return axios.get(url.href, {
    ...agents,
    proxy: false,
    timeout: 5000,
    maxRedirects: 0,
    maxContentLength: 2 * 1024 * 1024,
    responseType: 'text',
    transformResponse: [(body) => body],
    validateStatus: () => true,
    headers: { 'User-Agent': 'WebShield Security Scanner/1.0' }
  });
};

// Opens a page and follows its redirects, checking every step
const openPage = async (domain, open = get, limit = 10) => {
  let url = `https://${domain}/`;
  let response;
  try {
    response = await open(url);
  } catch (error) {
    if (error instanceof PrivateAddressError) throw error;
    url = `http://${domain}/`;
    response = await open(url);
  }

  let redirects = 0;
  while (response.status >= 300 && response.status < 400 && response.headers.location) {
    if (++redirects > limit) throw new Error('Too many redirects');
    url = new URL(response.headers.location, url).href;
    response = await open(url);
  }
  return { url, redirects, status: response.status, headers: response.headers, html: String(response.data || '') };
};

// Stops a scan early if the domain points at a private address
const refusePrivate = (domain) =>
  new Promise((resolve, reject) => {
    safeLookup(domain, {}, (error) => (error instanceof PrivateAddressError ? reject(error) : resolve()));
  });

module.exports = { isPublicAddress, safeLookup, get, openPage, refusePrivate, PrivateAddressError };
