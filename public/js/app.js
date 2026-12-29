import { getSession, logout } from './api.js';
import {
  brandMark, icon, themeToggleButton, escapeHtml, initials, formatRole, toast,
  loadingTemplate, closeAllModals,
} from './ui.js';
import { renderLanding } from './pages/landing.js';
import { dashboardPage } from './pages/dashboard.js';
import { catalogPage, courseDetailPage } from './pages/catalog.js';
import { manageCoursesPage } from './pages/manage.js';
import { myCoursesPage } from './pages/learning.js';
import { submissionsPage } from './pages/submissions.js';
import { categoriesPage } from './pages/categories.js';
import { chatPage, resetChat } from './pages/chat.js';

const THEME_KEY = 'educourse_theme';
const root = document.getElementById('app');

let currentController = null;
let currentCleanups = [];
let shellAbort = null;
let shellApi = null;
let shellUserKey = null;
let renderSeq = 0;

/* ---------- Tema ---------- */

function initTheme() {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let stored = null;
  try { stored = localStorage.getItem(THEME_KEY); } catch { /* abaikan */ }
  applyTheme(stored === 'dark' || stored === 'light' ? stored : (media.matches ? 'dark' : 'light'));
  const onChange = (event) => {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch { /* abaikan */ }
    if (!saved) applyTheme(event.matches ? 'dark' : 'light');
  };
  if (media.addEventListener) media.addEventListener('change', onChange);
  else if (media.addListener) media.addListener(onChange);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  syncThemeButtons();
}

function syncThemeButtons() {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.querySelectorAll('[data-action="toggle-theme"]').forEach((button) => {
    const label = dark ? 'Gunakan mode terang' : 'Gunakan mode gelap';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });
}

function onDocumentClick(event) {
  const toggle = event.target.closest('[data-action="toggle-theme"]');
  if (!toggle) return;
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, next); } catch { /* abaikan */ }
  applyTheme(next);
}

/* ---------- Cleanup ---------- */

function cleanupCurrent() {
  if (currentController) {
    currentController.abort();
    currentController = null;
  }
  const cleanups = currentCleanups;
  currentCleanups = [];
  closeAllModals();
  cleanups.forEach((fn) => { try { fn(); } catch { /* abaikan */ } });
}

function cleanupShell() {
  if (shellAbort) {
    shellAbort.abort();
    shellAbort = null;
  }
  shellApi = null;
  shellUserKey = null;
  document.body.classList.remove('sidebar-open');
}

/* ---------- Utilitas route ---------- */

function parseHash() {
  const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const [pathPart, ...queryParts] = raw.split('?');
  let path = pathPart || '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return { path, query: new URLSearchParams(queryParts.join('?')) };
}

const routes = [
  {
    pattern: /^\/dashboard$/,
    label: 'Dashboard',
    loading: 'Memuat dashboard...',
    navKey: 'dashboard',
    render: (ctx) => dashboardPage(ctx),
  },
  {
    pattern: /^\/courses$/,
    label: 'Katalog Kursus',
    loading: 'Memuat katalog kursus...',
    navKey: 'courses',
    render: (ctx) => catalogPage(ctx),
  },
  {
    pattern: /^\/courses\/(\d+)$/,
    label: 'Detail Kursus',
    loading: 'Memuat kursus...',
    navKey: (role) => (role === 'student' ? 'courses' : 'manage-courses'),
    paramNames: ['id'],
    render: (ctx) => courseDetailPage(ctx),
  },
  {
    pattern: /^\/manage\/courses$/,
    label: (role) => (role === 'admin' ? 'Kelola Kursus' : 'Kursus Saya'),
    loading: 'Memuat kursus...',
    navKey: 'manage-courses',
    roles: ['instructor', 'admin'],
    render: (ctx) => manageCoursesPage(ctx),
  },
  {
    pattern: /^\/my-courses$/,
    label: 'Kursus Saya',
    loading: 'Memuat kursus Anda...',
    navKey: 'my-courses',
    roles: ['student'],
    render: (ctx) => myCoursesPage(ctx),
  },
  {
    pattern: /^\/submissions$/,
    label: (role) => (role === 'student' ? 'Tugas Saya' : 'Penilaian'),
    loading: 'Memuat pengumpulan...',
    navKey: 'submissions',
    render: (ctx) => submissionsPage(ctx),
  },
  {
    pattern: /^\/categories$/,
    label: 'Kategori',
    loading: 'Memuat kategori...',
    navKey: 'categories',
    roles: ['admin'],
    render: (ctx) => categoriesPage(ctx),
  },
  {
    pattern: /^\/chat$/,
    label: 'Asisten AI',
    loading: 'Menyiapkan asisten...',
    navKey: 'chat',
    render: (ctx) => chatPage(ctx),
  },
];

function matchRoute(path) {
  for (const def of routes) {
    const match = def.pattern.exec(path);
    if (!match) continue;
    const params = {};
    (def.paramNames || []).forEach((name, index) => { params[name] = match[index + 1]; });
    return { def, params };
  }
  return null;
}

/* ---------- Context ---------- */

function createContext({ seq, user, params = {}, query = new URLSearchParams(), shell = null }) {
  const controller = new AbortController();
  currentController = controller;
  const cleanups = [];
  currentCleanups = cleanups;
  return {
    user,
    role: user.role,
    params,
    query,
    root,
    page: () => document.getElementById('page'),
    on(target, type, handler, options = {}) {
      if (target) target.addEventListener(type, handler, { ...options, signal: controller.signal });
    },
    onCleanup(fn) {
      if (typeof fn === 'function') cleanups.push(fn);
    },
    isCurrent() {
      return seq === renderSeq;
    },
    navigate(hash) {
      if (window.location.hash === hash) route();
      else window.location.hash = hash;
    },
    reload({ preserveScroll = true } = {}) {
      route({ scrollY: preserveScroll ? window.scrollY : 0 });
    },
    setTitle(title) {
      if (shell) shell.setTitle(title);
      document.title = `${title} — EduCourse`;
    },
  };
}

/* ---------- Shell ---------- */

function navItems(role) {
  const items = [
    { key: 'dashboard', href: '#/dashboard', label: 'Dashboard', icon: 'dashboard', group: 'main' },
    { key: 'courses', href: '#/courses', label: 'Katalog Kursus', icon: 'book-open', group: 'main' },
  ];
  if (role === 'student') {
    items.push(
      { key: 'my-courses', href: '#/my-courses', label: 'Kursus Saya', icon: 'book', group: 'main' },
      { key: 'submissions', href: '#/submissions', label: 'Tugas Saya', icon: 'clipboard', group: 'main' },
    );
  } else if (role === 'instructor') {
    items.push(
      { key: 'manage-courses', href: '#/manage/courses', label: 'Kursus Saya', icon: 'folder', group: 'main' },
      { key: 'submissions', href: '#/submissions', label: 'Penilaian', icon: 'clipboard', group: 'main' },
    );
  } else if (role === 'admin') {
    items.push(
      { key: 'manage-courses', href: '#/manage/courses', label: 'Kelola Kursus', icon: 'folder', group: 'main' },
      { key: 'submissions', href: '#/submissions', label: 'Penilaian', icon: 'clipboard', group: 'main' },
      { key: 'categories', href: '#/categories', label: 'Kategori', icon: 'tags', group: 'main' },
    );
  }
  items.push({ key: 'chat', href: '#/chat', label: 'Asisten AI', icon: 'sparkles', group: 'assistant' });
  return items;
}

function navLink(item) {
  return `<a class="nav-item" href="${item.href}" data-nav-key="${item.key}">
    ${icon(item.icon, 19)}<span>${escapeHtml(item.label)}</span>
  </a>`;
}

function shellTemplate(user) {
  const items = navItems(user.role);
  const mainItems = items.filter((item) => item.group === 'main');
  return `
    <button type="button" class="skip-link">Lewati ke konten utama</button>
    <div class="shell">
      <div class="sidebar-overlay" data-action="close-sidebar" aria-hidden="true"></div>
      <aside class="sidebar" id="sidebar" aria-label="Navigasi utama">
        <div class="sidebar-head">
          <a class="brand brand-sidebar" href="#/dashboard" aria-label="EduCourse — dashboard">
            <span class="brand-symbol">${brandMark(34)}</span>
            <span class="brand-name">EduCourse</span>
          </a>
          <button type="button" class="icon-btn sidebar-close" data-action="close-sidebar" aria-label="Tutup menu">${icon('close', 20)}</button>
        </div>

        <div class="sidebar-role">
          <span class="role-pill"><span class="role-dot"></span>${escapeHtml(formatRole(user.role))}</span>
        </div>

        <nav class="sidebar-nav" aria-label="Menu aplikasi">
          <p class="nav-label">Ruang Belajar</p>
          ${mainItems.map(navLink).join('')}
          <p class="nav-label">Asisten</p>
          ${items.filter((item) => item.group === 'assistant').map(navLink).join('')}
        </nav>

        <div class="sidebar-foot">
          <a class="nav-item nav-doc" href="/api-docs" target="_blank" rel="noopener">
            ${icon('file-text', 18)}<span>Dokumentasi API</span>${icon('external-link', 14, 'nav-doc-ext')}
          </a>
          <div class="user-card">
            <span class="avatar" aria-hidden="true">${escapeHtml(initials(user.name))}</span>
            <div class="user-meta">
              <strong title="${escapeHtml(user.name)}">${escapeHtml(user.name)}</strong>
              <span title="${escapeHtml(user.email || formatRole(user.role))}">${escapeHtml(user.email || formatRole(user.role))}</span>
            </div>
            <button type="button" class="icon-btn user-logout" id="logout-btn" aria-label="Keluar dari akun" title="Keluar">${icon('logout', 18)}</button>
          </div>
        </div>
      </aside>

      <div class="main-column">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="sidebar">${icon('menu', 22)}</button>
            <span class="topbar-title" id="topbar-title">Ruang belajar</span>
          </div>
          <div class="topbar-right">
            <a class="topbar-doc" href="/api-docs" target="_blank" rel="noopener">${icon('file-text', 17)}<span>Dokumentasi API</span></a>
            ${themeToggleButton()}
          </div>
        </header>
        <main id="page" class="page" tabindex="-1"></main>
      </div>
    </div>`;
}

function buildShell(user) {
  cleanupShell();
  root.innerHTML = shellTemplate(user);
  syncThemeButtons();

  const pageEl = document.getElementById('page');
  const sidebar = document.getElementById('sidebar');
  const menuToggle = document.getElementById('menu-toggle');
  const topbarTitle = document.getElementById('topbar-title');
  const logoutBtn = document.getElementById('logout-btn');
  const skipButton = root.querySelector('.skip-link');
  const controller = new AbortController();
  shellAbort = controller;
  const { signal } = controller;

  const openSidebar = () => {
    document.body.classList.add('sidebar-open');
    menuToggle.setAttribute('aria-expanded', 'true');
  };
  const closeSidebar = () => {
    document.body.classList.remove('sidebar-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  menuToggle.addEventListener('click', openSidebar, { signal });
  root.querySelectorAll('[data-action="close-sidebar"]').forEach((el) => {
    el.addEventListener('click', closeSidebar, { signal });
  });
  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeSidebar();
  }, { signal });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) closeSidebar();
  }, { signal });
  skipButton?.addEventListener('click', () => pageEl.focus(), { signal });
  logoutBtn?.addEventListener('click', () => handleLogout(logoutBtn), { signal });

  shellApi = {
    setTitle(title) {
      if (topbarTitle) topbarTitle.textContent = title;
    },
    setActiveNav(key) {
      root.querySelectorAll('.sidebar-nav [data-nav-key]').forEach((link) => {
        const active = link.dataset.navKey === key;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    },
  };
  return shellApi;
}

function ensureShell(user) {
  const key = `${user.id}:${user.role}`;
  const pageExists = Boolean(document.getElementById('page'));
  if (pageExists && shellUserKey === key && shellApi) return shellApi;
  const api = buildShell(user);
  shellUserKey = key;
  return api;
}

async function handleLogout(button) {
  if (!button || button.disabled) return;
  button.disabled = true;
  button.classList.add('is-busy-icon');
  try {
    await logout();
  } finally {
    resetChat();
    try { history.replaceState(null, '', '#/'); } catch { /* abaikan */ }
    route();
    toast('Anda telah keluar. Sampai jumpa lagi!', 'info');
  }
}

/* ---------- State halaman ---------- */

function renderLandingView() {
  cleanupShell();
  document.body.classList.remove('sidebar-open');
  const seq = renderSeq;
  const controller = new AbortController();
  currentController = controller;
  const cleanups = [];
  currentCleanups = cleanups;
  const ctx = {
    on(target, type, handler, options = {}) {
      if (target) target.addEventListener(type, handler, { ...options, signal: controller.signal });
    },
    onCleanup(fn) {
      if (typeof fn === 'function') cleanups.push(fn);
    },
    isCurrent() { return seq === renderSeq; },
  };
  document.title = 'EduCourse — Belajar dengan tenang, tumbuh bersama';
  renderLanding(root, { ...ctx, onAuthenticated: handleAuthenticated });
  syncThemeButtons();
}

function handleAuthenticated() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/' || !raw.startsWith('/')) {
    try { history.replaceState(null, '', '#/dashboard'); } catch { /* abaikan */ }
  }
  route();
}

function statePage({ iconName, title, message, actions = '', tone = 'neutral' }) {
  return `<section class="state-page" aria-labelledby="state-title">
    <div class="state-card state-${tone}">
      <div class="state-icon">${icon(iconName, 30)}</div>
      <p class="eyebrow">EduCourse</p>
      <h1 id="state-title">${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <div class="state-actions">${actions}</div>
    </div>
  </section>`;
}

function renderForbidden(pageEl, shell) {
  shell.setActiveNav('');
  shell.setTitle('Akses ditolak');
  document.title = 'Akses ditolak — EduCourse';
  pageEl.innerHTML = statePage({
    iconName: 'lock',
    title: 'Halaman ini bukan untuk peran Anda',
    message: 'Akun Anda tidak memiliki izin untuk membuka halaman tersebut. Kembali ke dashboard untuk melanjutkan.',
    actions: '<a class="btn btn-primary" href="#/dashboard">Kembali ke dashboard</a>',
  });
}

function renderNotFound(pageEl, shell) {
  shell.setActiveNav('');
  shell.setTitle('Halaman tidak ditemukan');
  document.title = 'Halaman tidak ditemukan — EduCourse';
  pageEl.innerHTML = statePage({
    iconName: 'search',
    title: 'Halaman tidak ditemukan',
    message: 'Tautan mungkin sudah berubah atau halaman sudah tidak tersedia.',
    actions: '<a class="btn btn-primary" href="#/dashboard">Kembali ke dashboard</a>',
  });
}

function renderRouteError(ctx, err) {
  const pageEl = ctx.page();
  const status = Number(err?.status || 0);
  let iconName = 'alert-triangle';
  let title = 'Terjadi kesalahan';
  let message = err?.message || 'Halaman tidak dapat dimuat saat ini. Silakan coba lagi.';
  if (status === 403) {
    iconName = 'lock';
    title = 'Akses ditolak';
    message = err?.message || 'Anda tidak memiliki izin untuk membuka data ini.';
  } else if (status === 404) {
    iconName = 'search';
    title = 'Data tidak ditemukan';
    message = err?.message || 'Data yang Anda cari tidak tersedia atau sudah dihapus.';
  } else if (status === 0) {
    iconName = 'refresh';
    title = 'Koneksi terputus';
    message = err?.message || 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.';
  }
  pageEl.innerHTML = statePage({
    iconName,
    title,
    message,
    actions: `<button type="button" class="btn btn-primary" data-retry>${icon('refresh', 17)} Coba lagi</button>
      <a class="btn btn-outline" href="#/dashboard">Ke dashboard</a>`,
  });
  const retry = pageEl.querySelector('[data-retry]');
  ctx.on(retry, 'click', () => ctx.reload({ preserveScroll: false }));
}

/* ---------- Router ---------- */

async function route({ scrollY = 0 } = {}) {
  cleanupCurrent();
  const seq = ++renderSeq;
  const session = getSession();

  if (!session) {
    renderLandingView();
    return;
  }

  const user = session.user;
  let parsed = parseHash();
  if (parsed.path === '/') {
    try { history.replaceState(null, '', '#/dashboard'); } catch { /* abaikan */ }
    parsed = parseHash();
  }

  const shell = ensureShell(user);
  const pageEl = document.getElementById('page');
  const match = matchRoute(parsed.path);

  if (!match) {
    renderNotFound(pageEl, shell);
    window.scrollTo(0, 0);
    return;
  }

  const { def, params } = match;
  if (def.roles && !def.roles.includes(user.role)) {
    renderForbidden(pageEl, shell);
    window.scrollTo(0, 0);
    return;
  }

  const label = typeof def.label === 'function' ? def.label(user.role) : def.label;
  const navKey = typeof def.navKey === 'function' ? def.navKey(user.role) : def.navKey;
  shell.setActiveNav(navKey || '');
  shell.setTitle(label);
  document.title = `${label} — EduCourse`;
  pageEl.innerHTML = loadingTemplate(`Memuat ${label.toLowerCase()}...`);

  const ctx = createContext({ seq, user, params, query: parsed.query, shell });
  try {
    const result = await def.render(ctx);
    if (!ctx.isCurrent()) return;
    if (result && result.html !== undefined) pageEl.innerHTML = result.html;
    if (result?.mount) result.mount(pageEl, ctx);
    window.scrollTo(0, scrollY);
  } catch (err) {
    if (!ctx.isCurrent()) return;
    renderRouteError(ctx, err);
    window.scrollTo(0, 0);
  }
}

function onSessionExpired() {
  resetChat();
  route();
  toast('Sesi Anda sudah berakhir. Silakan masuk kembali.', 'info');
}

/* ---------- Start ---------- */

initTheme();
document.addEventListener('click', onDocumentClick);
window.addEventListener('hashchange', () => route());
window.addEventListener('ec:session-expired', onSessionExpired);

const bootHash = window.location.hash;
if (!bootHash || bootHash === '#' || bootHash === '#/') {
  try { history.replaceState(null, '', '#/'); } catch { /* abaikan */ }
}
route();
