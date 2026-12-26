const crud = require('./crudFactory');
const { Submission, Assignment } = require('../models');
const { courseIds } = require('./access');
const { httpError } = require('../middleware/auth');

module.exports = crud({
  model: Submission,
  search: ['answer'],
  fields(req) {
    if (req.user.role === 'student') return req.method === 'POST' ? ['assignment_id', 'answer'] : ['answer'];
    return req.method === 'PUT' ? ['score'] : [];
  },
  async scope(req) {
    if (req.user.role === 'admin') return {};
    if (req.user.role === 'student') return { student_id: req.user.id };
    const tasks = await Assignment.findAll({ where: { course_id: await courseIds(req.user) } });
    return { assignment_id: tasks.map((a) => a.id) };
  },
  async check(req, data, item) {
    if (req.method === 'DELETE' && req.user.role === 'instructor') throw httpError(403, 'Akses ditolak');
    if (item) return;
    if (req.user.role !== 'student') throw httpError(403, 'Hanya siswa yang mengumpulkan');
    const task = data.assignment_id && await Assignment.findByPk(data.assignment_id);
    if (!task || !(await courseIds(req.user)).includes(task.course_id))
      throw httpError(403, 'Anda tidak terdaftar di kursus ini');
    data.student_id = req.user.id;
  },
});