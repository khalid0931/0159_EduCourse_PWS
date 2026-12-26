require('dotenv').config();
const { db, User } = require('../models');

(async () => {
  const [n] = await User.update({ role: 'admin' }, { where: { email: process.argv[2] } });
  console.log(n ? 'Berhasil jadi admin' : 'Email tidak ditemukan');
  await db.close();
})();