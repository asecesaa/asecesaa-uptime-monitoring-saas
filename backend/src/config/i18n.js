// Minimal i18n stub - no external dependencies needed
const i18n = {
  init: (req, res, next) => next(), // No-op middleware
  t: (key) => key // Returns key as-is
};

module.exports = i18n;
