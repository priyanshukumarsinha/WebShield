/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  console.error(err.stack);

  const statusCode = err.statusCode || 500;
  // our own mistakes go to the log, not to the visitor
  const message = statusCode < 500 ? err.message : 'Something went wrong. Please try again.';

  res.status(statusCode).json({
    error: {
      message: message,
      status: statusCode,
      timestamp: new Date().toISOString()
    }
  });
};

module.exports = { errorHandler };