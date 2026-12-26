const { Course, Enrollment } = require('../models');
const { httpError } = require('../middleware/auth');

// Daftar id kursus milik/diikuti user. null = semua (admin)
exports.courseIds = async (user) => {
  if (user.role === 'admin') return null;
  if (user.role === 'instructor')
    return (await Course.findAll({ where: { instructor_id: user.id } })).map((c) => c.id);
  return (await Enrollment.findAll({ where: { student_id: user.id } })).map((e) => e.course_id);
};

exports.mustOwn = async (user, courseId) => {
  const course = await Course.findByPk(courseId);
  if (!course) throw httpError(400, 'course_id tidak valid');
  if (user.role !== 'admin' && course.instructor_id !== user.id)
    throw httpError(403, 'Bukan kursus Anda');
};