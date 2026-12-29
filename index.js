require('dotenv').config();
const path = require('path');
const express = require('express');
const app = express();

app.use(express.json());

// Aset frontend (CSS & ES modules). index.html tidak dilayani sebagai direktori index
// agar root "/" tetap bisa melakukan negosiasi konten JSON vs HTML.
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

app.get('/', (req, res) => {
  if (req.accepts(['json', 'html']) === 'html') {
    res.set('Cache-Control', 'no-cache');
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
  return res.json({ message: 'EduCourse API aktif' });
});

app.use(require('./docs/swagger'));
app.use(require('./routes/chatPage'));
app.use(require('./routes/api'));
app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));
app.use(require('./middleware/error'));

if (!process.env.VERCEL) app.listen(3000, () => console.log('http://localhost:3000'));
module.exports = app;
