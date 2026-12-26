const crud = require('./crudFactory');
const { Category } = require('../models');

module.exports = crud({
  model: Category,
  search: ['name', 'description'],
  fields: () => ['name', 'description'],
});