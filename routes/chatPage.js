const router = require('express').Router();

// Halaman chatbot lama diarahkan ke SPA EduCourse (hash route #/chat).
router.get('/chatbot', (req, res) => res.redirect('/#/chat'));

module.exports = router;
