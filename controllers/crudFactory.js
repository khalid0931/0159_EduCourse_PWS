const { Op } = require('sequelize');
const { httpError } = require('../middleware/auth');

module.exports = ({ model, search, fields, scope = () => ({}), check = () => {} }) => {
  const pick = (req) => Object.fromEntries(
    fields(req).filter((k) => req.body?.[k] !== undefined).map((k) => [k, req.body[k]]));

  const find = async (req) => {
    const item = /^\d+$/.test(req.params.id) &&
      await model.findOne({ where: { [Op.and]: [{ id: req.params.id }, await scope(req)] } });
    if (!item) throw httpError(404, 'Data tidak ditemukan');
    return item;
  };

  return {
    async list(req, res) {
      const where = [await scope(req)];
      const q = req.query.search;
      if (q) where.push({ [Op.or]: search.map((f) => ({ [f]: { [Op.iLike]: `%${q}%` } })) });
      res.json(await model.findAll({ where: { [Op.and]: where }, order: [['id', 'ASC']] }));
    },
    async detail(req, res) {
      res.json(await find(req));
    },
    async create(req, res) {
      const data = pick(req);
      await check(req, data, null);
      res.status(201).json(await model.create(data));
    },
    async update(req, res) {
      const item = await find(req);
      const data = pick(req);
      await check(req, data, item);
      res.json(await item.update(data));
    },
    async remove(req, res) {
      const item = await find(req);
      await check(req, {}, item);
      await item.destroy();
      res.json({ message: 'Data dihapus' });
    },
  };
};