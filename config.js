require('dotenv').config();

const options = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
  dialectModule: require('pg'), // dibutuhkan di Vercel
  logging: false,
  define: { underscored: true }, // kolom created_at, updated_at
  dialectOptions: process.env.DB_SSL === 'true'
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
};

module.exports = { development: options, production: options };