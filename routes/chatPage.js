const router = require('express').Router();

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Asisten EduCourse</title>
<style>
  :root { color-scheme: light dark; --bg:#eef3f1; --card:#fff; --ink:#14302b; --accent:#0f6b58; --bot:#e3ede9; }
  @media (prefers-color-scheme: dark) { :root { --bg:#10201d; --card:#172c27; --ink:#e6f1ee; --accent:#2f9c83; --bot:#223c36; } }
  * { box-sizing: border-box; }
  body { margin:0; height:100dvh; display:flex; flex-direction:column; background:var(--bg); color:var(--ink); font:16px/1.5 system-ui, sans-serif; }
  main { width:100%; max-width:640px; margin:0 auto; flex:1; min-height:0; display:flex; flex-direction:column; padding:16px; gap:12px; }
  h1 { margin:0; font:600 1.5rem Georgia, serif; }
  form { display:flex; gap:8px; }
  #login { flex-direction:column; }
  [hidden] { display:none !important; }
  input, button { font:inherit; padding:12px; border-radius:8px; border:1px solid var(--accent); }
  input { flex:1; min-width:0; background:var(--card); color:var(--ink); }
  button { background:var(--accent); color:#fff; cursor:pointer; }
  button:disabled { opacity:.5; }
  #chat { flex:1; min-height:0; display:flex; flex-direction:column; gap:12px; }
  #log { flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:8px; }
  .msg { max-width:85%; padding:10px 14px; border-radius:14px; white-space:pre-wrap; overflow-wrap:anywhere; background:var(--bot); align-self:flex-start; }
  .me { align-self:flex-end; background:var(--accent); color:#fff; }
  #error { margin:0; min-height:1.5em; }
</style>
</head>
<body>
<main>
  <h1>Asisten EduCourse</h1>
  <form id="login">
    <input id="email" type="email" placeholder="Email" aria-label="Email" required>
    <input id="password" type="password" placeholder="Password" aria-label="Password" required>
    <button>Masuk</button>
  </form>
  <section id="chat" hidden>
    <div id="log" aria-live="polite"></div>
    <form id="ask">
      <input id="message" maxlength="500" placeholder="Tanya tentang kursus" aria-label="Pesan" required autocomplete="off">
      <button id="send">Kirim</button>
    </form>
  </section>
  <p id="error" role="alert"></p>
</main>
<script>
  var token = '';
  function el(id) { return document.getElementById(id); }
  function show(loggedIn) { el('login').hidden = loggedIn; el('chat').hidden = !loggedIn; }
  function add(text, mine) {
    var d = document.createElement('div');
    d.className = mine ? 'msg me' : 'msg';
    d.textContent = text;
    el('log').appendChild(d);
    el('log').scrollTop = el('log').scrollHeight;
    return d;
  }
  async function post(path, body) {
    var res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) { var e = new Error(data.message || 'Permintaan gagal'); e.status = res.status; throw e; }
    return data;
  }
  el('login').onsubmit = async function (ev) {
    ev.preventDefault();
    el('error').textContent = '';
    try {
      var data = await post('/auth/login', { email: el('email').value, password: el('password').value });
      token = data.accessToken;
      show(true);
      if (!el('log').children.length) add('Halo! Mau belajar apa hari ini?');
    } catch (e) { el('error').textContent = e.message; }
  };
  el('ask').onsubmit = async function (ev) {
    ev.preventDefault();
    var text = el('message').value.trim();
    if (!text) return;
    el('error').textContent = '';
    el('message').value = '';
    el('send').disabled = true;
    add(text, true);
    var wait = add('Sedang menjawab...');
    try {
      wait.textContent = (await post('/chat', { message: text })).reply;
    } catch (e) {
      wait.remove();
      el('message').value = text;
      if (e.status === 401) { show(false); el('error').textContent = 'Sesi habis, silakan masuk lagi.'; }
      else el('error').textContent = e.message;
    }
    el('send').disabled = false;
  };
</script>
</body>
</html>`;

router.get('/chatbot', (req, res) => res.send(html));

module.exports = router;