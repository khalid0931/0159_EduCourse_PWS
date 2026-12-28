const router = require('express').Router();
const { auth, allow } = require('../middleware/auth');
const a = require('../controllers/authController');
const e = require('../controllers/enrollmentController');

router.post('/auth/register', a.register);
router.post('/auth/login', a.login);
router.post('/auth/refresh', a.refresh);
router.post('/auth/logout', auth, a.logout);
router.post('/courses/:id/enroll', auth, allow('student'), e.enroll);
router.get('/me/courses', auth, allow('student'), e.myCourses);

const crud = (path, c, ...writers) => {
  router.get(path, auth, c.list);
  router.get(`${path}/:id`, auth, c.detail);
  router.post(path, auth, allow(...writers), c.create);
  router.put(`${path}/:id`, auth, allow(...writers), c.update);
  router.delete(`${path}/:id`, auth, allow(...writers), c.remove);
};

crud('/categories', require('../controllers/categoryController'), 'admin');
crud('/courses', require('../controllers/courseController'), 'instructor', 'admin');
crud('/lessons', require('../controllers/lessonController'), 'instructor', 'admin');
crud('/assignments', require('../controllers/assignmentController'), 'instructor', 'admin');
crud('/submissions', require('../controllers/submissionController'), 'student', 'instructor', 'admin');

router.post('/chat', auth, require('../controllers/chatController').chat);
module.exports = router;