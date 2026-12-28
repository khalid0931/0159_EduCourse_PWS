const router = require('express').Router();

const s = { type: 'string' };
const i = { type: 'integer' };
const json = (properties) => ({ content: { 'application/json': { schema: { type: 'object', properties } } } });
const paths = {};
const add = (path, method, tag, body, out, code = 200, open = false) => {
  paths[path] ??= {};
  paths[path][method] = {
    tags: [tag],
    ...(open && { security: [] }),
    parameters: [
      ...(path.includes('{id}') ? [{ in: 'path', name: 'id', required: true, schema: i }] : []),
      ...(method === 'get' && !path.includes('{id}') && tag !== 'me' ? [{ in: 'query', name: 'search', schema: s }] : []),
    ],
    ...(body && { requestBody: json(body) }),
    responses: {
      [code]: { description: 'Berhasil', ...(out && json(out)) },
      400: { description: 'Input salah' }, 401: { description: 'Belum login' },
      403: { description: 'Ditolak' }, 404: { description: 'Tidak ditemukan' },
      409: { description: 'Data bentrok' },
    },
  };
};

const login = { email: s, password: s };
add('/auth/register', 'post', 'auth', { name: s, ...login, role: s }, { id: i, name: s, email: s, role: s }, 201, true);
add('/auth/login', 'post', 'auth', login, { accessToken: s, refreshToken: s }, 200, true);
add('/auth/refresh', 'post', 'auth', { refreshToken: s }, { accessToken: s }, 200, true);
add('/auth/logout', 'post', 'auth', null, { message: s });
add('/courses/{id}/enroll', 'post', 'courses', null, { id: i, course_id: i, student_id: i }, 201);
add('/me/courses', 'get', 'me', null, null);
add('/chat', 'post', 'chat', { message: s }, { reply: s });

const resources = {
  categories: { name: s, description: s },
  courses: { title: s, description: s, category_id: i },
  lessons: { course_id: i, title: s, content: s, order: i },
  assignments: { course_id: i, title: s, instruction: s, due_date: s },
  submissions: { assignment_id: i, answer: s, score: i },
};
for (const [name, body] of Object.entries(resources)) {
  const out = { id: i, ...body };
  add(`/${name}`, 'get', name, null, null);
  add(`/${name}`, 'post', name, body, out, 201);
  add(`/${name}/{id}`, 'get', name, null, out);
  add(`/${name}/{id}`, 'put', name, body, out);
  add(`/${name}/{id}`, 'delete', name, null, { message: s });
}

const spec = {
  openapi: '3.0.0',
  info: { title: 'EduCourse API', version: '1.0.0' },
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
  security: [{ bearer: [] }],
  paths,
};

const cdn = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';
router.get('/openapi.json', (req, res) => res.json(spec));
router.get('/api-docs', (req, res) => res.send(`<!doctype html>
<link rel="stylesheet" href="${cdn}/swagger-ui.css">
<div id="ui"></div>
<script src="${cdn}/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/openapi.json', dom_id: '#ui' })</script>`));

module.exports = router;