const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { createController } = require('../controllers/scoreController');
const { validateDomain } = require('../middleware/validation');

// Every scan calls about ten outside services, so one person cannot run them without end
const limitTo = (limit) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { message: 'Too many scans. Please wait a minute and try again.' } }
  });

const createRoutes = (controller = createController()) => {
  const router = express.Router();

  router.get('/score', limitTo(10), validateDomain, controller.getDomainScore);
  router.post('/reports/:id', limitTo(10), controller.shareReport);
  router.get('/reports/:id', limitTo(60), controller.getReport);

  // Health check
  router.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return router;
};

module.exports = { createRoutes };
