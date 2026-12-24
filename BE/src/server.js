const dotenv = require('dotenv');
dotenv.config();

const { createApp } = require('./app');
const PORT = process.env.PORT || 3000;

createApp().listen(PORT, () => {
  console.log(`WebShield server running on port ${PORT}`);
  console.log(`Access the API at http://localhost:${PORT}/score?domain=example.com`);
});
