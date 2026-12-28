const { Sequelize, DataTypes } = require('sequelize');
const config = require('../config/config')[process.env.NODE_ENV || 'development'];
const db = new Sequelize(process.env.DATABASE_URL, config);

const text = (type = DataTypes.STRING) => ({ type, allowNull: false, validate: { notEmpty: true } });
const fk = () => ({ type: DataTypes.INTEGER, allowNull: false });

const User = db.define('user', {
  name: text(),
  email: { ...text(), unique: true, validate: { isEmail: true } },
  password: text(),
  role: text(),
  refresh_token: DataTypes.STRING,
});
const Category = db.define('category', { name: text(), description: DataTypes.TEXT });
const Course = db.define('course', {
  title: text(), description: DataTypes.TEXT, category_id: fk(), instructor_id: fk(),
});
const Lesson = db.define('lesson', {
  course_id: fk(), title: text(), content: text(DataTypes.TEXT), order: DataTypes.INTEGER,
});
const Assignment = db.define('assignment', {
  course_id: fk(), title: text(), instruction: text(DataTypes.TEXT), due_date: DataTypes.DATE,
});
const Submission = db.define('submission', {
  assignment_id: fk(), student_id: fk(), answer: text(DataTypes.TEXT),
  score: { type: DataTypes.INTEGER, validate: { min: 0, max: 100 } },
});
const Enrollment = db.define('enrollment', { course_id: fk(), student_id: fk() });

// Relasi one-to-many
Category.hasMany(Course, { foreignKey: 'category_id' });
User.hasMany(Course, { foreignKey: 'instructor_id' });
Course.hasMany(Lesson, { foreignKey: 'course_id' });
Course.hasMany(Assignment, { foreignKey: 'course_id' });
Assignment.hasMany(Submission, { foreignKey: 'assignment_id' });
User.hasMany(Submission, { foreignKey: 'student_id' });
// Relasi many-to-many lewat enrollments
User.belongsToMany(Course, { through: Enrollment, as: 'enrolledCourses', foreignKey: 'student_id', otherKey: 'course_id' });
Course.belongsToMany(User, { through: Enrollment, as: 'students', foreignKey: 'course_id', otherKey: 'student_id' });

module.exports = { db, User, Category, Course, Lesson, Assignment, Submission, Enrollment };