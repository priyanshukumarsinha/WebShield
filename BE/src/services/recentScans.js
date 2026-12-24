/**
 * Keeps finished scans for a few minutes. Asking about the same site again gives
 * the same answer, and does not use up the outside services.
 */
const createRecentScans = (scan, { keepMs = 10 * 60 * 1000, limit = 500, now = Date.now } = {}) => {
  const scans = new Map(); // host -> { started, result }, oldest first

  const isFresh = (entry) => entry && now() - entry.started < keepMs;

  return {
    get(site) {
      const known = scans.get(site.host);
      if (isFresh(known)) return known.result;

      const entry = { started: now(), result: scan(site) };
      scans.delete(site.host);
      scans.set(site.host, entry);
      if (scans.size > limit) scans.delete(scans.keys().next().value);

      // a scan that failed is not an answer, so the next person can try again
      entry.result.catch(() => scans.get(site.host) === entry && scans.delete(site.host));
      return entry.result;
    },

    async find(id) {
      for (const entry of scans.values()) {
        const result = isFresh(entry) && (await entry.result.catch(() => null));
        if (result && result.id === id) return result;
      }
      return null;
    }
  };
};

module.exports = { createRecentScans };
