const crud = require('./crudFactory');
const { Assignment } = require('../models');
const { courseIds, mustOwn } = require('./access');

module.exports = crud({
  model: Assignment,
  search: ['title', 'instruction'],
  fields: () => ['course_id', 'title', 'instruction', 'due_date'],
  async scope(req) {
    const ids = await courseIds(req.user);
    return ids ? { course_id: ids } : {};
  },
  async check(req, data, item) {
    if (item) await mustOwn(req.user, item.course_id);
    if (!item || data.course_id) await mustOwn(req.user, data.course_id ?? null);
  },
});