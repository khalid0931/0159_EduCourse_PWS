'use strict';

module.exports = {
  async up(q, S) {
    const str = { type: S.STRING, allowNull: false };
    const txt = { type: S.TEXT, allowNull: false };
    const ref = (model, onDelete = 'CASCADE') => ({
      type: S.INTEGER, allowNull: false, references: { model, key: 'id' }, onDelete,
    });
    const table = (name, cols) => q.createTable(name, {
      id: { type: S.INTEGER, autoIncrement: true, primaryKey: true },
      ...cols,
      created_at: { type: S.DATE, allowNull: false },
      updated_at: { type: S.DATE, allowNull: false },
    });

    await table('users', {
      name: str, email: { ...str, unique: true }, password: str, role: str, refresh_token: S.STRING,
    });
    await table('categories', { name: str, description: S.TEXT });
    await table('courses', {
      title: str, description: S.TEXT,
      category_id: ref('categories', 'RESTRICT'), instructor_id: ref('users'),
    });
    await table('lessons', { course_id: ref('courses'), title: str, content: txt, order: S.INTEGER });
    await table('assignments', { course_id: ref('courses'), title: str, instruction: txt, due_date: S.DATE });
    await table('submissions', {
      assignment_id: ref('assignments'), student_id: ref('users'), answer: txt, score: S.INTEGER,
    });
    await table('enrollments', { course_id: ref('courses'), student_id: ref('users') });
    await q.addConstraint('submissions', { fields: ['assignment_id', 'student_id'], type: 'unique', name: 'uq_submission' });
    await q.addConstraint('enrollments', { fields: ['course_id', 'student_id'], type: 'unique', name: 'uq_enrollment' });
  },
  async down(q) {
    for (const t of ['enrollments', 'submissions', 'assignments', 'lessons', 'courses', 'categories', 'users']) {
      await q.dropTable(t);
    }
  },
};