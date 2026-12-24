const express = require('express');
const cors = require('cors');
const { createRoutes } = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');

const createApp = (controller) => {
  const app = express();

  // Behind a proxy such as nginx, every visitor seems to have the proxy's address.
  // Set TRUST_PROXY to the number of proxies, or the scan limit is shared by everyone.
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

  app.use(cors());
  app.use('/', createRoutes(controller));
  app.use(errorHandler);

  return app;
};

module.exports = { createApp };
