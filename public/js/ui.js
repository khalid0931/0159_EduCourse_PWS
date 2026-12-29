/* Utilitas tampilan: ikon, toast, modal, dan formatter. */

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  'book-open': '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  tags: '<path d="M20.6 13.4 12 22l-9-9V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.9 19.1 1.4-1.4"/><path d="m17.7 6.3 1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  'alert-triangle': '<path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
  'external-link': '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.2 3.2"/><path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13.3-1.7 7.7 5.5-3 5.5 3-1.7-7.7"/>',
  'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  'graduation-cap': '<path d="m22 10-10-5L2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/><path d="M22 10v6"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  'message-circle': '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.8 8.8 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>',
  'circle-check': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.3 2.3 4.7-4.7"/>',
  'user-plus': '<path d="M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
  'arrow-up-right': '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
};

export function icon(name, size = 20, className = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="icon${className ? ` ${className}` : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function brandMark(size = 36) {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
    <rect width="40" height="40" rx="12" fill="currentColor"/>
    <path d="M9 15.5 20 10l11 5.5L20 21 9 15.5Z" fill="var(--surface)" stroke="var(--surface)" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M13 18.6v5.2c0 2.1 3.1 4.2 7 4.2s7-2.1 7-4.2v-5.2" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M31 15.5v6" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

export function themeToggleButton() {
  return `<button type="button" class="icon-btn theme-toggle" data-action="toggle-theme" aria-label="Ganti tema tampilan" title="Ganti tema tampilan">
    ${icon('sun', 18, 'theme-icon theme-icon-sun')}${icon('moon', 18, 'theme-icon theme-icon-moon')}
  </button>`;
}

export function $(selector, root = document) {
  return root.querySelector(selector);
}

export function $$(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export function formatRole(role) {
  return { student: 'Siswa', instructor: 'Instruktur', admin: 'Admin' }[role] || role || 'Pengguna';
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'EC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || 'Kawan';
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function toDateTimeLocal(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dueBadge(dueDate, { submitted = false } = {}) {
  if (!dueDate) return `<span class="badge badge-neutral">${icon('calendar', 14)} Tanpa tenggat</span>`;
  const d = new Date(dueDate);
  if (Number.isNaN(d.getTime())) return `<span class="badge badge-neutral">${icon('calendar', 14)} Tanpa tenggat</span>`;
  const diff = d.getTime() - Date.now();
  if (submitted) {
    return `<span class="badge badge-neutral">${icon('calendar', 14)} Tenggat ${escapeHtml(formatDateTime(d))}</span>`;
  }
  if (diff < 0) {
    return `<span class="badge badge-danger">${icon('clock', 14)} Lewat tenggat · ${escapeHtml(formatDateTime(d))}</span>`;
  }
  if (diff <= 3 * 24 * 60 * 60 * 1000) {
    return `<span class="badge badge-warning">${icon('clock', 14)} Tenggat ${escapeHtml(formatDateTime(d))}</span>`;
  }
  return `<span class="badge badge-neutral">${icon('calendar', 14)} Tenggat ${escapeHtml(formatDateTime(d))}</span>`;
}

export function scoreBadge(score) {
  if (score === null || score === undefined) {
    return `<span class="badge badge-warning">${icon('clock', 14)} Belum dinilai</span>`;
  }
  return `<span class="badge badge-success">${icon('award', 14)} Nilai ${escapeHtml(score)}/100</span>`;
}

export function badge(label, tone = 'neutral', iconName = '') {
  return `<span class="badge badge-${tone}">${iconName ? icon(iconName, 14) : ''} ${escapeHtml(label)}</span>`;
}

export function pageHeader({ eyebrow = '', title, description = '', actions = '' }) {
  return `<header class="page-head">
    <div class="page-head-text">
      ${eyebrow ? `<p class="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
      <h1>${escapeHtml(title)}</h1>
      ${description ? `<p class="page-desc">${escapeHtml(description)}</p>` : ''}
    </div>
    ${actions ? `<div class="page-head-actions">${actions}</div>` : ''}
  </header>`;
}

export function emptyState({ iconName = 'info', title, text = '', action = '' }) {
  return `<div class="empty-state">
    <div class="empty-icon">${icon(iconName, 28)}</div>
    <h3>${escapeHtml(title)}</h3>
    ${text ? `<p>${escapeHtml(text)}</p>` : ''}
    ${action ? `<div class="empty-action">${action}</div>` : ''}
  </div>`;
}

export function loadingTemplate(label = 'Memuat halaman...') {
  return `<div class="page-loading" role="status" aria-live="polite">
    <div class="loading-head">
      <span class="skeleton-line w-25"></span>
      <span class="skeleton-line w-50 tall"></span>
      <span class="skeleton-line w-40"></span>
    </div>
    <div class="loading-grid">
      ${Array.from({ length: 4 }).map(() => `<div class="skeleton-card"><span class="skeleton-line w-30"></span><span class="skeleton-line w-80"></span><span class="skeleton-line w-60"></span></div>`).join('')}
    </div>
    <span class="sr-only">${escapeHtml(label)}</span>
  </div>`;
}

export function busy(button, isBusy, text = 'Memproses...') {
  if (!button) return;
  if (isBusy) {
    if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(text)}</span>`;
  } else {
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

export function showAlert(node, message, tone = 'error') {
  if (!node) return;
  const iconName = tone === 'success' ? 'circle-check' : tone === 'warning' ? 'alert-triangle' : 'alert-triangle';
  node.className = `form-alert form-alert-${tone}`;
  node.innerHTML = `${icon(iconName, 18)}<span>${escapeHtml(message)}</span>`;
  node.hidden = false;
}

export function clearAlert(node) {
  if (!node) return;
  node.hidden = true;
  node.innerHTML = '';
}

export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ---------- Toast ---------- */

export function toast(message, type = 'success', duration = 4200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const iconName = type === 'success' ? 'circle-check' : type === 'error' ? 'alert-triangle' : 'info';
  const node = document.createElement('div');
  node.className = `toast toast-${type}`;
  node.setAttribute('role', type === 'error' ? 'alert' : 'status');
  node.innerHTML = `<span class="toast-icon">${icon(iconName, 20)}</span>
    <p class="toast-message">${escapeHtml(message)}</p>
    <button type="button" class="toast-close" aria-label="Tutup notifikasi">${icon('close', 16)}</button>`;

  while (root.children.length >= 4) root.firstElementChild?.remove();
  root.appendChild(node);
  requestAnimationFrame(() => node.classList.add('is-visible'));

  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    node.classList.remove('is-visible');
    setTimeout(() => node.remove(), 220);
  };
  const timer = setTimeout(remove, duration);
  node.querySelector('.toast-close').addEventListener('click', () => {
    clearTimeout(timer);
    remove();
  });
}

/* ---------- Modal ---------- */

let modalCounter = 0;
const openModals = new Set();

export function closeAllModals() {
  Array.from(openModals).forEach((modal) => {
    try { modal.close(); } catch { /* abaikan */ }
  });
}

export function openModal({ title, subtitle = '', content = '', size = 'md' }) {
  const root = document.getElementById('modal-root');
  if (!root) throw new Error('Elemen #modal-root tidak ditemukan');
  const id = `modal-title-${++modalCounter}`;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal modal-${size}" role="dialog" aria-modal="true" aria-labelledby="${id}">
    <div class="modal-head">
      <div class="modal-head-text">
        <h2 id="${id}">${escapeHtml(title)}</h2>
        ${subtitle ? `<p class="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
      </div>
      <button type="button" class="icon-btn modal-close" aria-label="Tutup dialog">${icon('close', 20)}</button>
    </div>
    <div class="modal-body">${content}</div>
  </div>`;
  root.appendChild(overlay);
  document.body.classList.add('modal-open');

  const dialog = overlay.querySelector('.modal');
  const onCloseCallbacks = [];
  let closed = false;
  let modalApi = null;

  const focusables = () => Array.from(dialog.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )).filter((el) => el.offsetParent !== null || el === document.activeElement);

  const close = () => {
    if (closed) return;
    closed = true;
    if (modalApi) openModals.delete(modalApi);
    document.removeEventListener('keydown', onKeyDown, true);
    overlay.classList.remove('is-open');
    onCloseCallbacks.forEach((cb) => { try { cb(); } catch { /* abaikan */ } });
    setTimeout(() => {
      overlay.remove();
      if (!root.querySelector('.modal-overlay')) document.body.classList.remove('modal-open');
    }, 180);
  };

  const onKeyDown = (event) => {
    if (!overlay.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab') {
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  document.addEventListener('keydown', onKeyDown, true);
  overlay.querySelector('.modal-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (event) => {
    if (event.target === overlay) close();
  });

  requestAnimationFrame(() => {
    overlay.classList.add('is-open');
    const target = dialog.querySelector('[data-autofocus]')
      || dialog.querySelector('.modal-body input:not([type="hidden"]), .modal-body select, .modal-body textarea, .modal-body button');
    if (target) target.focus();
  });

  modalApi = {
    overlay,
    dialog,
    body: overlay.querySelector('.modal-body'),
    close,
    onClose(cb) {
      if (closed) cb();
      else onCloseCallbacks.push(cb);
    },
  };
  openModals.add(modalApi);
  return modalApi;
}

export function confirmDialog({
  title = 'Konfirmasi',
  message = 'Apakah Anda yakin?',
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  tone = 'danger',
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const modal = openModal({
      title,
      size: 'sm',
      content: `<div class="confirm-body">
        <div class="confirm-icon confirm-icon-${tone}">${icon(tone === 'danger' ? 'trash' : 'info', 24)}</div>
        <p>${escapeHtml(message)}</p>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-cancel>${escapeHtml(cancelLabel)}</button>
        <button type="button" class="btn btn-${tone === 'danger' ? 'danger' : 'primary'}" data-confirm data-autofocus>${escapeHtml(confirmLabel)}</button>
      </div>`,
    });
    modal.onClose(() => finish(false));
    modal.body.querySelector('[data-cancel]').addEventListener('click', () => {
      finish(false);
      modal.close();
    });
    modal.body.querySelector('[data-confirm]').addEventListener('click', () => {
      finish(true);
      modal.close();
    });
  });
}

/* ---------- Form helper ---------- */

export function fieldError(form, name, message) {
  const input = form.elements[name];
  const holder = form.querySelector(`[data-error-for="${name}"]`);
  if (input && input.classList) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (holder) {
    holder.textContent = message || '';
    holder.hidden = !message;
  }
}

export function clearFieldErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((el) => {
    el.textContent = '';
    el.hidden = true;
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.setAttribute('aria-invalid', 'false'));
}
