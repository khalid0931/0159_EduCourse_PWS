const SESSION_KEY = 'educourse_session_v1';
const PROFILE_KEY = 'educourse_profile_v1';

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let session = loadSession();
let refreshPromise = null;

function decodeJwt(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function readProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function rememberProfile(user) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: user.name, email: user.email }));
  } catch {
    /* localStorage bisa tidak tersedia */
  }
}

function nameFromEmail(email) {
  const local = String(email || '').split('@')[0] || '';
  const words = local.split(/[._-]+/).filter(Boolean);
  if (!words.length) return 'Pengguna';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.accessToken || !data?.refreshToken) return null;
    const refresh = decodeJwt(data.refreshToken);
    if (!refresh || (refresh.exp && refresh.exp * 1000 <= Date.now())) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    const access = decodeJwt(data.accessToken);
    if (!access?.id || !access?.role) return null;
    const saved = readProfile();
    const email = data.user?.email || saved?.email || '';
    const sameEmail = saved?.email && email && saved.email.toLowerCase() === email.toLowerCase();
    return {
      ...data,
      user: {
        id: access.id,
        role: access.role,
        email,
        name: data.user?.name || (sameEmail ? saved.name : '') || nameFromEmail(email),
      },
    };
  } catch {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* abaikan */ }
    return null;
  }
}

function persistSession() {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* abaikan */
  }
}

function removeSession() {
  session = null;
  try { localStorage.removeItem(SESSION_KEY); } catch { /* abaikan */ }
}

function expireSession() {
  if (!session) return;
  removeSession();
  window.dispatchEvent(new CustomEvent('ec:session-expired'));
}

export function getSession() {
  return session;
}

export function clearSession() {
  removeSession();
}

function statusMessage(status) {
  switch (status) {
    case 400: return 'Permintaan tidak valid. Periksa kembali data yang diisi.';
    case 401: return 'Sesi berakhir. Silakan masuk kembali.';
    case 403: return 'Anda tidak memiliki akses untuk tindakan ini.';
    case 404: return 'Data yang dicari tidak ditemukan.';
    case 409: return 'Data sudah ada atau masih dipakai.';
    case 500: return 'Terjadi kesalahan pada server. Coba lagi nanti.';
    default: return 'Permintaan gagal diproses.';
  }
}

function parseBody(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

async function request(path, { method = 'GET', body, auth = true, timeout = 20000 } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    if (!session?.accessToken) throw new ApiError('Anda belum masuk.', 401);
    headers.Authorization = `Bearer ${session.accessToken}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Permintaan melebihi batas waktu. Coba lagi.', 0);
    }
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 0);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text().catch(() => '');
  const data = parseBody(text);
  const message = typeof data === 'object' && data && typeof data.message === 'string' && data.message.trim()
    ? data.message.trim()
    : statusMessage(res.status);
  return { ok: res.ok, status: res.status, data, message };
}

async function refreshSession() {
  if (!session?.refreshToken) return null;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const result = await request('/auth/refresh', {
          method: 'POST',
          body: { refreshToken: session.refreshToken },
          auth: false,
        });
        if (!result.ok || !result.data?.accessToken) return null;
        if (!session) return null;
        session = { ...session, accessToken: result.data.accessToken };
        persistSession();
        return result.data.accessToken;
      } catch (err) {
        // Gangguan jaringan/batas waktu bukan alasan untuk menghapus sesi pengguna.
        if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) throw err;
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

/**
 * Panggil endpoint API. Token di-refresh otomatis satu kali saat menerima 401.
 * @param {string} path
 * @param {{method?: string, body?: any, auth?: boolean, timeout?: number, allowRefresh?: boolean, silent401?: boolean, _retried?: boolean}} options
 */
export async function api(path, options = {}) {
  const {
    auth = true,
    allowRefresh = true,
    silent401 = false,
    _retried = false,
  } = options;

  let result;
  try {
    result = await request(path, options);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Terjadi kesalahan tak terduga.', 0);
  }

  if (result.status === 401 && auth && !silent401) {
    if (!_retried && allowRefresh && session?.refreshToken) {
      const token = await refreshSession();
      if (token) return api(path, { ...options, _retried: true });
    }
    expireSession();
  }

  if (!result.ok) throw new ApiError(result.message, result.status, result.data);
  return result.data;
}

export async function login(email, password, { name } = {}) {
  const cleanEmail = String(email || '').trim();
  const result = await request('/auth/login', {
    method: 'POST',
    body: { email: cleanEmail, password },
    auth: false,
  });
  if (!result.ok) throw new ApiError(result.message, result.status, result.data);

  const { accessToken, refreshToken } = result.data || {};
  if (!accessToken || !refreshToken) throw new ApiError('Respons login tidak lengkap.', 500);
  const payload = decodeJwt(accessToken);
  if (!payload?.id || !payload?.role) throw new ApiError('Token login tidak valid.', 500);

  const saved = readProfile();
  const sameEmail = saved?.email && cleanEmail && saved.email.toLowerCase() === cleanEmail.toLowerCase();
  const displayName = (name && String(name).trim())
    || (sameEmail ? saved.name : '')
    || nameFromEmail(cleanEmail);

  const user = {
    id: payload.id,
    role: payload.role,
    email: cleanEmail,
    name: displayName,
  };
  session = { accessToken, refreshToken, user };
  persistSession();
  rememberProfile(user);
  return session;
}

export async function registerAccount({ name, email, password, role }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  const result = await request('/auth/register', {
    method: 'POST',
    body: { name: cleanName, email: cleanEmail, password, role },
    auth: false,
  });
  if (!result.ok) throw new ApiError(result.message, result.status, result.data);
  return login(cleanEmail, password, { name: cleanName });
}

export async function logout() {
  try {
    if (session) {
      await api('/auth/logout', {
        method: 'POST',
        allowRefresh: false,
        silent401: true,
        timeout: 8000,
      });
    }
  } catch {
    /* Sesi lokal tetap dibersihkan walau server tidak merespons. */
  } finally {
    removeSession();
  }
}
