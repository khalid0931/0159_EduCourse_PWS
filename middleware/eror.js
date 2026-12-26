module.exports = (err, req, res, next) => {
  const map = {
    SequelizeUniqueConstraintError: [409, 'Data sudah ada'],
    SequelizeForeignKeyConstraintError: [409, 'Relasi data tidak valid atau masih dipakai'],
    SequelizeValidationError: [400, err.message],
    SequelizeDatabaseError: [400, 'Format data tidak valid'],
  };
  const [status, message] = map[err.name] || [err.status || 500, err.message];
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Kesalahan server' : message });
};