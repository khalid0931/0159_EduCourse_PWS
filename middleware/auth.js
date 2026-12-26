const jwt = require('jsonwebtoken');
const httpError = (status, message) => Object.assign(new Error(message), { status });

const auth = (req, res, next) => {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return next(httpError(401, 'Token tidak ada'));
  try {
    req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    next();
  } catch {
    next(httpError(401, 'Token tidak valid atau kedaluwarsa'));
  }
};

const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(httpError(403, 'Akses ditolak'));

module.exports = { auth, allow, httpError };