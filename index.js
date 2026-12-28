require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json());
app.get('/', (req, res) => res.json({ message: 'EduCourse API aktif' }));
app.use(require('./docs/swagger'));
app.use(require('./routes/chatPage'));
app.use(require('./routes/api'));
app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));
app.use(require('./middleware/error'));

if (!process.env.VERCEL) app.listen(3000, () => console.log('http://localhost:3000'));
module.exports = app;