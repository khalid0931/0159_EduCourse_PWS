const crud = require('./crudFactory');
const { Course } = require('../models');
const { httpError } = require('../middleware/auth');

module.exports = crud({
  model: Course,
  search: ['title', 'description'],
  fields: () => ['title', 'description', 'category_id'],
  check(req, data, item) {
    if (!item) data.instructor_id = req.user.id;
    else if (req.user.role !== 'admin' && item.instructor_id !== req.user.id)
      throw httpError(403, 'Bukan kursus Anda');
  },
});