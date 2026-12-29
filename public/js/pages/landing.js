import { login, registerAccount } from '../api.js';
import {
  brandMark, icon, escapeHtml, firstName, busy, toast, showAlert, clearAlert,
  clearFieldErrors, fieldError, themeToggleButton,
} from '../ui.js';

const FEATURES = [
  {
    icon: 'book-open',
    title: 'Katalog yang terarah',
    text: 'Temukan kursus berdasarkan kategori, lalu ikuti kelasnya dengan satu langkah pendaftaran.',
  },
  {
    icon: 'clipboard',
    title: 'Kelas yang terstruktur',
    text: 'Materi tersusun rapi dan tugas memiliki tenggat jelas, sehingga fokus belajar tetap terjaga.',
  },
  {
    icon: 'award',
    title: 'Umpan balik yang nyata',
    text: 'Kumpulkan jawaban, lihat nilai dari instruktur, dan pahami perkembanganmu di satu tempat.',
  },
  {
    icon: 'sparkles',
    title: 'Asisten AI bawaan',
    text: 'Bingung memilih kelas? Tanyakan tujuan belajarmu dan dapatkan rekomendasi dari katalog yang tersedia.',
  },
];

const STEPS = [
  { num: '01', title: 'Masuk sesuai peran', text: 'Daftar sebagai siswa atau instruktur, lalu mulai dari dashboard yang disesuaikan untukmu.' },
  { num: '02', title: 'Belajar atau mengajar', text: 'Siswa memilih kursus dan membuka materi. Instruktur menyusun kursus, materi, dan tugas.' },
  { num: '03', title: 'Kumpulkan dan nilai', text: 'Siswa mengirim jawaban, instruktur memberi nilai, dan semua tercatat dengan jelas.' },
];

function landingTemplate() {
  return `<div class="landing">
    <div class="landing-bg" aria-hidden="true"><span class="orb orb-1"></span><span class="orb orb-2"></span></div>

    <header class="landing-nav container">
      <a class="brand" href="#/" aria-label="EduCourse — beranda">
        <span class="brand-symbol">${brandMark(38)}</span>
        <span class="brand-name">EduCourse</span>
      </a>
      <nav class="landing-links" aria-label="Navigasi halaman">
        <button type="button" class="nav-text" data-scroll="fitur">Fitur</button>
        <button type="button" class="nav-text" data-scroll="alur">Alur belajar</button>
        <a class="nav-text" href="/api-docs" target="_blank" rel="noopener">Dokumentasi API ${icon('external-link', 14)}</a>
      </nav>
      <div class="landing-actions">
        ${themeToggleButton()}
        <button type="button" class="btn btn-ghost landing-login" data-auth-tab="login">Masuk</button>
        <button type="button" class="btn btn-primary" data-auth-tab="register">Daftar gratis</button>
      </div>
    </header>

    <main>
      <section class="hero container" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="hero-eyebrow"><span class="pulse-dot" aria-hidden="true"></span> Platform kursus online EduCourse</p>
          <h1 id="hero-title">Belajar dengan tenang, <em>tumbuh</em> bersama.</h1>
          <p class="hero-lead">Satu ruang untuk instruktur menyusun kelas dan siswa mengejar ilmu — ditemani asisten AI yang membantu memilih kursus yang tepat.</p>

          <div class="hero-actions">
            <button type="button" class="btn btn-primary btn-lg" data-auth-tab="register">Mulai belajar ${icon('arrow-right', 18)}</button>
            <button type="button" class="btn btn-outline btn-lg" data-scroll="fitur">Kenali fiturnya</button>
          </div>

          <ul class="hero-points" aria-label="Keunggulan singkat">
            <li>${icon('circle-check', 18)} Materi &amp; tugas tertata</li>
            <li>${icon('circle-check', 18)} Penilaian langsung</li>
            <li>${icon('circle-check', 18)} Asisten AI 24 jam</li>
          </ul>

          <div class="hero-roles" aria-label="Peran pengguna">
            <span class="hero-roles-label">Dibuat untuk</span>
            <span class="role-chip">${icon('graduation-cap', 16)} Siswa</span>
            <span class="role-chip">${icon('book-open', 16)} Instruktur</span>
            <span class="role-chip">${icon('shield', 16)} Admin</span>
          </div>
        </div>

        <div class="auth-side" id="auth">
          <div class="auth-glow" aria-hidden="true"></div>
          <div class="auth-card">
            <div class="auth-tabs" role="tablist" aria-label="Pilih masuk atau daftar">
              <button type="button" class="auth-tab is-active" id="tab-login" role="tab" aria-selected="true" aria-controls="panel-login" data-auth-tab="login">Masuk</button>
              <button type="button" class="auth-tab" id="tab-register" role="tab" aria-selected="false" aria-controls="panel-register" tabindex="-1" data-auth-tab="register">Daftar</button>
            </div>

            <section id="panel-login" role="tabpanel" aria-labelledby="tab-login" tabindex="-1">
              <div class="auth-heading">
                <h2>Selamat datang kembali</h2>
                <p>Lanjutkan perjalanan belajarmu dari tempat terakhir.</p>
              </div>
              <div class="form-alert" id="login-alert" role="alert" hidden></div>
              <form id="login-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="login-email">Email</label>
                  <div class="input-icon">
                    ${icon('mail', 18)}
                    <input id="login-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com" required>
                  </div>
                  <p class="field-error" data-error-for="email" hidden></p>
                </div>
                <div class="field">
                  <div class="label-row">
                    <label for="login-password">Password</label>
                  </div>
                  <div class="input-icon input-with-action">
                    ${icon('lock', 18)}
                    <input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Masukkan password" required>
                    <button type="button" class="password-toggle" data-toggle-password="login-password" aria-label="Tampilkan password">${icon('eye', 18)}</button>
                  </div>
                  <p class="field-error" data-error-for="password" hidden></p>
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg">Masuk ke EduCourse ${icon('arrow-right', 18)}</button>
              </form>
              <p class="auth-switch">Belum punya akun? <button type="button" class="link-btn" data-auth-tab="register">Daftar sekarang</button></p>
            </section>

            <section id="panel-register" role="tabpanel" aria-labelledby="tab-register" tabindex="-1" hidden>
              <div class="auth-heading">
                <h2>Buat akun baru</h2>
                <p>Pilih peranmu dan mulai dalam hitungan detik.</p>
              </div>
              <div class="form-alert" id="register-alert" role="alert" hidden></div>
              <form id="register-form" class="form-stack" novalidate>
                <div class="field">
                  <label for="register-name">Nama lengkap</label>
                  <input id="register-name" name="name" type="text" autocomplete="name" placeholder="Contoh: Khalid Mutiara" required>
                  <p class="field-error" data-error-for="name" hidden></p>
                </div>
                <div class="field">
                  <label for="register-email">Email</label>
                  <input id="register-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com" required>
                  <p class="field-error" data-error-for="email" hidden></p>
                </div>
                <div class="field-row">
                  <div class="field">
                    <label for="register-password">Password</label>
                    <div class="input-with-action">
                      <input id="register-password" name="password" type="password" autocomplete="new-password" placeholder="Min. 8 karakter" minlength="8" required>
                      <button type="button" class="password-toggle" data-toggle-password="register-password" aria-label="Tampilkan password">${icon('eye', 18)}</button>
                    </div>
                    <p class="field-error" data-error-for="password" hidden></p>
                  </div>
                  <div class="field">
                    <label for="register-confirm">Ulangi password</label>
                    <input id="register-confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Ketik ulang" required>
                    <p class="field-error" data-error-for="confirm" hidden></p>
                  </div>
                </div>

                <fieldset class="role-fieldset">
                  <legend>Daftar sebagai</legend>
                  <div class="role-options">
                    <label class="role-option">
                      <input type="radio" name="role" value="student" checked>
                      <span class="role-option-body">
                        <span class="role-option-icon">${icon('graduation-cap', 20)}</span>
                        <span><strong>Siswa</strong><small>Ikuti kursus &amp; kumpulkan tugas</small></span>
                      </span>
                    </label>
                    <label class="role-option">
                      <input type="radio" name="role" value="instructor">
                      <span class="role-option-body">
                        <span class="role-option-icon">${icon('book-open', 20)}</span>
                        <span><strong>Instruktur</strong><small>Buat kursus, materi &amp; tugas</small></span>
                      </span>
                    </label>
                  </div>
                  <p class="field-hint">Akun admin hanya dapat dibuat oleh pengelola server.</p>
                </fieldset>

                <button type="submit" class="btn btn-primary btn-block btn-lg">Buat akun ${icon('arrow-right', 18)}</button>
              </form>
              <p class="auth-switch">Sudah punya akun? <button type="button" class="link-btn" data-auth-tab="login">Masuk di sini</button></p>
            </section>
          </div>
          <p class="auth-footnote">${icon('shield', 15)} Sesi masuk diamankan dengan JWT dan refresh token.</p>
        </div>
      </section>

      <section class="landing-section container" id="fitur" aria-labelledby="fitur-title">
        <div class="section-heading">
          <p class="eyebrow">Fitur utama</p>
          <h2 id="fitur-title">Semua yang dibutuhkan untuk satu semester yang lebih ringan.</h2>
          <p>Dari memilih kelas sampai menerima nilai, setiap langkah terasa sederhana dan jelas.</p>
        </div>
        <div class="feature-grid">
          ${FEATURES.map((f, index) => `<article class="feature-card">
            <div class="feature-top">
              <span class="feature-icon">${icon(f.icon, 24)}</span>
              <span class="feature-num">0${index + 1}</span>
            </div>
            <h3>${escapeHtml(f.title)}</h3>
            <p>${escapeHtml(f.text)}</p>
          </article>`).join('')}
        </div>
      </section>

      <section class="landing-section container" id="alur" aria-labelledby="alur-title">
        <div class="section-heading section-heading-center">
          <p class="eyebrow">Alur belajar</p>
          <h2 id="alur-title">Tiga langkah, satu ruang belajar.</h2>
        </div>
        <div class="steps-grid">
          ${STEPS.map((step) => `<article class="step-card">
            <span class="step-num">${step.num}</span>
            <h3>${escapeHtml(step.title)}</h3>
            <p>${escapeHtml(step.text)}</p>
          </article>`).join('')}
        </div>
      </section>

      <section class="landing-section container">
        <div class="cta-band">
          <div>
            <p class="eyebrow eyebrow-light">Siap memulai?</p>
            <h2>Ruang belajar berikutnya dimulai dari satu akun.</h2>
            <p>Gratis, cepat, dan langsung terhubung dengan kelas yang tersedia.</p>
          </div>
          <div class="cta-actions">
            <button type="button" class="btn btn-light btn-lg" data-auth-tab="register">Daftar sekarang ${icon('arrow-right', 18)}</button>
            <button type="button" class="btn btn-on-dark btn-lg" data-auth-tab="login">Sudah punya akun</button>
          </div>
        </div>
      </section>
    </main>

    <footer class="landing-footer container">
      <div class="brand brand-footer">
        <span class="brand-symbol">${brandMark(32)}</span>
        <span class="brand-name">EduCourse</span>
      </div>
      <p>Platform kursus online untuk proyek Pengembangan Web Service.</p>
      <div class="footer-links">
        <a href="/api-docs" target="_blank" rel="noopener">Dokumentasi API</a>
        <button type="button" class="link-btn" data-scroll="fitur">Fitur</button>
      </div>
    </footer>
  </div>`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function renderLanding(root, ctx) {
  root.innerHTML = landingTemplate();
  const loginForm = root.querySelector('#login-form');
  const registerForm = root.querySelector('#register-form');
  const loginAlert = root.querySelector('#login-alert');
  const registerAlert = root.querySelector('#register-alert');
  const loginPanel = root.querySelector('#panel-login');
  const registerPanel = root.querySelector('#panel-register');
  const tabs = Array.from(root.querySelectorAll('.auth-tab'));
  let mode = 'login';

  function setMode(next, { focus = false } = {}) {
    mode = next === 'register' ? 'register' : 'login';
    tabs.forEach((tab) => {
      const active = tab.dataset.authTab === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    loginPanel.hidden = mode !== 'login';
    registerPanel.hidden = mode !== 'register';
    if (mode === 'login') {
      clearAlert(loginAlert);
      clearFieldErrors(loginForm);
    } else {
      clearAlert(registerAlert);
      clearFieldErrors(registerForm);
    }
    if (focus) {
      const target = mode === 'login' ? loginForm.elements.email : registerForm.elements.name;
      target?.focus({ preventScroll: true });
    }
  }

  ctx.on(root, 'click', (event) => {
    const tabButton = event.target.closest('[data-auth-tab]');
    if (tabButton) {
      event.preventDefault();
      setMode(tabButton.dataset.authTab);
      const auth = root.querySelector('#auth');
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      auth?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      const target = mode === 'login' ? loginForm.elements.email : registerForm.elements.name;
      target?.focus({ preventScroll: true });
      return;
    }

    const scrollButton = event.target.closest('[data-scroll]');
    if (scrollButton) {
      event.preventDefault();
      const target = root.querySelector(`#${scrollButton.dataset.scroll}`);
      if (target) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
      return;
    }

    const toggle = event.target.closest('[data-toggle-password]');
    if (toggle) {
      const input = root.querySelector(`#${toggle.dataset.togglePassword}`);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.innerHTML = icon(show ? 'eye-off' : 'eye', 18);
      toggle.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
    }
  });

  ctx.on(root.querySelector('.auth-tabs'), 'keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setMode(mode === 'login' ? 'register' : 'login');
    root.querySelector(`.auth-tab[data-auth-tab="${mode}"]`)?.focus();
  });

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAlert(loginAlert);
    clearFieldErrors(loginForm);
    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;
    let valid = true;
    if (!email) { fieldError(loginForm, 'email', 'Email wajib diisi.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { fieldError(loginForm, 'email', 'Format email belum benar.'); valid = false; }
    if (!password) { fieldError(loginForm, 'password', 'Password wajib diisi.'); valid = false; }
    if (!valid) return;

    const submit = loginForm.querySelector('button[type="submit"]');
    busy(submit, true, 'Memeriksa akun...');
    try {
      const session = await login(email, password);
      toast(`Selamat datang, ${firstName(session.user.name)}!`, 'success');
      ctx.onAuthenticated();
    } catch (err) {
      const message = err.status === 401
        ? 'Email atau password salah. Periksa kembali lalu coba lagi.'
        : err.message;
      showAlert(loginAlert, message, 'error');
      if (err.status === 401) loginForm.elements.password.focus();
    } finally {
      busy(submit, false);
    }
  });

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAlert(registerAlert);
    clearFieldErrors(registerForm);
    const name = registerForm.elements.name.value.trim();
    const email = registerForm.elements.email.value.trim();
    const password = registerForm.elements.password.value;
    const confirm = registerForm.elements.confirm.value;
    const role = registerForm.querySelector('input[name="role"]:checked')?.value || 'student';
    let valid = true;
    if (name.length < 2) { fieldError(registerForm, 'name', 'Nama minimal 2 karakter.'); valid = false; }
    if (!email) { fieldError(registerForm, 'email', 'Email wajib diisi.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { fieldError(registerForm, 'email', 'Format email belum benar.'); valid = false; }
    if (password.length < 8) { fieldError(registerForm, 'password', 'Password minimal 8 karakter.'); valid = false; }
    if (confirm !== password) { fieldError(registerForm, 'confirm', 'Konfirmasi password tidak sama.'); valid = false; }
    if (!valid) return;

    const submit = registerForm.querySelector('button[type="submit"]');
    busy(submit, true, 'Membuat akun...');
    try {
      const session = await registerAccount({ name, email, password, role });
      toast(`Akun berhasil dibuat. Selamat datang, ${firstName(session.user.name)}!`, 'success');
      ctx.onAuthenticated();
    } catch (err) {
      const message = err.status === 409
        ? 'Email ini sudah terdaftar. Silakan masuk menggunakan email tersebut.'
        : err.message;
      showAlert(registerAlert, message, 'error');
      if (err.status === 409) {
        loginForm.elements.email.value = email;
        registerForm.reset();
      }
    } finally {
      busy(submit, false);
    }
  });

  setMode('login');
}
