const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { httpError } = require('../middleware/auth');

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const accessToken = (u) =>
  jwt.sign({ id: u.id, role: u.role }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });

exports.register = async (req, res) => {
  const { name, email, password, role = 'student' } = req.body || {};
  if (!name || !email || typeof password !== 'string' || password.length < 8)
    throw httpError(400, 'name, email, dan password (min. 8 karakter) wajib diisi');
  if (!['student', 'instructor'].includes(role)) throw httpError(400, 'Role tidak diizinkan');
  const user = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ id: user.id, name, email, role });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw httpError(400, 'email dan password wajib diisi');
  const user = await User.findOne({ where: { email } });
  if (!user || !(await bcrypt.compare(String(password), user.password)))
    throw httpError(401, 'Email atau password salah');
  const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  await user.update({ refresh_token: hash(refreshToken) });
  res.json({ accessToken: accessToken(user), refreshToken });
};

exports.refresh = async (req, res) => {
  const { refreshToken } = req.body || {};
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw httpError(401, 'Refresh token tidak valid');
  }
  const user = await User.findByPk(payload.id);
  if (!user || user.refresh_token !== hash(refreshToken)) throw httpError(401, 'Refresh token sudah dicabut');
  res.json({ accessToken: accessToken(user) });
};

exports.logout = async (req, res) => {
  await User.update({ refresh_token: null }, { where: { id: req.user.id } });
  res.json({ message: 'Logout berhasil' });
};