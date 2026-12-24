const tls = require('tls');
const { safeLookup } = require('../../lib/safeFetch');

/**
 * Checks TLS certificate information for a domain
 */
const check = async (domain) => {
  return new Promise((resolve) => {
    let timeout;
    let socket;
    
    const handleError = (error) => {
      if (timeout) clearTimeout(timeout);
      if (socket) socket.destroy();
      
      resolve({
        issuer: null,
        validFrom: null,
        validTo: null,
        daysToExpiry: null,
        trusted: null,
        tlsVersion: null,
        ciphers: [],
        error: `Connection Error: ${error.message}`
      });
    };
    
    try {
      timeout = setTimeout(() => {
        handleError(new Error('Connection timeout'));
      }, 10000);
      
      socket = tls.connect({
        host: domain,
        port: 443,
        servername: domain,
        lookup: safeLookup,
        rejectUnauthorized: false,
        timeout: 10000
      });
      
      socket.on('secureConnect', () => {
        clearTimeout(timeout);
        
        try {
          const cert = socket.getPeerCertificate(true);
          const tlsVersion = socket.getProtocol();
          // false when the certificate is self-made, expired or for another site
          const trusted = socket.authorized;
          const cipherName = socket.getCipher().name;
          
          const issuer = cert.issuer && cert.issuer.O 
            ? cert.issuer.O 
            : (cert.issuer && cert.issuer.CN ? cert.issuer.CN : null);
          
          const validFrom = cert.valid_from ? new Date(cert.valid_from) : null;
          const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
          
          const daysToExpiry = validTo 
            ? Math.max(0, Math.floor((validTo - new Date()) / (1000 * 60 * 60 * 24))) 
            : null;
          
          socket.destroy();
          
          resolve({
            issuer,
            validFrom: validFrom ? validFrom.toISOString() : null,
            validTo: validTo ? validTo.toISOString() : null,
            daysToExpiry,
            trusted,
            tlsVersion,
            ciphers: [cipherName]
          });
        } catch (error) {
          handleError(error);
        }
      });
      
      socket.on('error', handleError);
      socket.on('timeout', () => handleError(new Error('Socket timeout')));
    } catch (error) {
      handleError(error);
    }
  });
};

module.exports = { check };