const path = require('path');
const { scanDomain } = require('../services/domainScanner');
const { createRecentScans } = require('../services/recentScans');
const { createReports } = require('../services/reports');

const notFound = (res, message) => res.status(404).json({ error: { message } });

/**
 * Handles scans and the reports people share
 */
const createController = ({
  scans = createRecentScans(scanDomain),
  reports = createReports(process.env.REPORTS_DIR || path.join(__dirname, '../../reports'))
} = {}) => ({
  async getDomainScore(req, res, next) {
    try {
      res.json(await scans.get(req.site));
    } catch (error) {
      next(error);
    }
  },

  async shareReport(req, res, next) {
    try {
      const result = await scans.find(req.params.id);
      if (!result) return notFound(res, 'This scan is too old to share. Scan the site again first.');
      await reports.save(result);
      res.status(201).json({ id: result.id });
    } catch (error) {
      next(error);
    }
  },

  async getReport(req, res, next) {
    try {
      const report = await reports.read(req.params.id);
      if (!report) return notFound(res, 'This report does not exist, or is more than 30 days old.');
      res.json(report);
    } catch (error) {
      next(error);
    }
  }
});

module.exports = { createController };
