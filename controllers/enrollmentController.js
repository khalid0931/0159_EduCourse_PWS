const { User, Course, Enrollment } = require('../models');
const { httpError } = require('../middleware/auth');

exports.enroll = async (req, res) => {
  const course = /^\d+$/.test(req.params.id) && await Course.findByPk(req.params.id);
  if (!course) throw httpError(404, 'Kursus tidak ditemukan');
  res.status(201).json(await Enrollment.create({ course_id: course.id, student_id: req.user.id }));
};

exports.myCourses = async (req, res) => {
  const user = await User.findByPk(req.user.id);
  res.json(await user.getEnrolledCourses({ joinTableAttributes: [] }));
};