const { Course } = require('../models');
const { httpError } = require('../middleware/auth');

const MODEL = 'gemini-3.5-flash-lite';
const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

exports.chat = async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message || message.length > 500) throw httpError(400, 'message wajib diisi (maks. 500 karakter)');

  const courses = await Course.findAll({ attributes: ['title', 'description'], limit: 30, raw: true });
  const system = `Anda asisten EduCourse. Jawab singkat dalam Bahasa Indonesia, hanya tentang belajar dan kursus.
Jangan mengarang kursus. Daftar kursus: ${JSON.stringify(courses)}`;

  const r = await fetch(URL_GEMINI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: message }] }],
    }),
    signal: AbortSignal.timeout(30000),
  }).catch(() => null);

  if (!r?.ok) {
    console.error('Gemini:', r ? `${r.status} ${await r.text()}` : 'tidak ada respons');
    throw httpError(502, 'Chatbot sedang tidak tersedia, coba lagi');
  }
  const data = await r.json();
  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
  if (!reply) throw httpError(502, 'Chatbot tidak memberi jawaban');
  res.json({ reply });
};