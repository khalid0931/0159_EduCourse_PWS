import { api } from '../api.js';
import { icon, escapeHtml, firstName } from '../ui.js';

const MAX_LENGTH = 500;
const SUGGESTIONS = [
  'Kursus apa yang cocok untuk belajar backend?',
  'Rekomendasi kursus untuk pemula',
  'Kursus apa yang membantu karier data?',
];

let messages = [];
let pending = false;
let pendingText = null;
let epoch = 0;
let activeRefresh = null;

export function resetChat() {
  epoch += 1;
  messages = [];
  pending = false;
  pendingText = null;
}

function logHtml(user) {
  if (!messages.length && !pending) {
    return `<div class="chat-welcome">
      <span class="chat-welcome-icon">${icon('sparkles', 28)}</span>
      <h2>Halo, ${escapeHtml(firstName(user.name))}! Mau belajar apa hari ini?</h2>
      <p>Saya bisa membantu memilih kursus dari katalog EduCourse. Coba salah satu pertanyaan berikut:</p>
      <div class="chat-suggestions">
        ${SUGGESTIONS.map((text) => `<button type="button" class="suggestion-chip" data-suggestion="${escapeHtml(text)}">${escapeHtml(text)} ${icon('arrow-up-right', 14)}</button>`).join('')}
      </div>
    </div>`;
  }

  const bubbles = messages.map((message, index) => {
    if (message.role === 'user') {
      return `<div class="chat-row chat-row-user">
        <div class="chat-bubble chat-bubble-user">${escapeHtml(message.text)}</div>
      </div>`;
    }
    const isLast = index === messages.length - 1;
    const canRetry = message.error && isLast && pendingText && !pending;
    return `<div class="chat-row chat-row-bot">
      <span class="chat-bot-avatar" aria-hidden="true">${icon('sparkles', 16)}</span>
      <div class="chat-bubble chat-bubble-bot${message.error ? ' is-error' : ''}">
        ${escapeHtml(message.text)}
        ${canRetry ? `<div class="chat-retry"><button type="button" class="btn btn-outline btn-sm" data-retry>${icon('refresh', 15)} Coba lagi</button></div>` : ''}
      </div>
    </div>`;
  }).join('');

  const typing = pending
    ? `<div class="chat-row chat-row-bot">
        <span class="chat-bot-avatar" aria-hidden="true">${icon('sparkles', 16)}</span>
        <div class="chat-bubble chat-bubble-bot chat-typing" aria-label="Asisten sedang menjawab">
          <span></span><span></span><span></span>
        </div>
      </div>`
    : '';

  return bubbles + typing;
}

async function sendMessage(rawText, { isRetry = false } = {}) {
  const text = String(rawText || '').trim();
  if (!text || pending) return;
  if (text.length > MAX_LENGTH) {
    pendingText = null;
    messages.push({ role: 'assistant', text: `Pesan terlalu panjang. Maksimal ${MAX_LENGTH} karakter.`, error: false });
    activeRefresh?.();
    return;
  }

  const requestEpoch = epoch;
  pending = true;
  if (isRetry) {
    while (messages.length && messages[messages.length - 1].error) messages.pop();
  } else {
    messages.push({ role: 'user', text });
  }
  pendingText = null;
  activeRefresh?.();

  try {
    const data = await api('/chat', { method: 'POST', body: { message: text }, timeout: 45000 });
    if (requestEpoch !== epoch) return;
    pending = false;
    messages.push({ role: 'assistant', text: data?.reply || 'Maaf, asisten tidak memberikan jawaban.' });
    activeRefresh?.();
  } catch (err) {
    if (requestEpoch !== epoch) return;
    pending = false;
    if (err.status === 401) return; // event sesi berakhir akan mengarahkan ke halaman masuk
    const fallback = err.status === 502
      ? 'Asisten sedang tidak tersedia. Coba lagi beberapa saat lagi.'
      : err.message || 'Maaf, pesan belum bisa diproses. Silakan coba lagi.';
    messages.push({ role: 'assistant', text: fallback, error: true });
    pendingText = text;
    activeRefresh?.();
  }
}

export async function chatPage(ctx) {
  const { user } = ctx;

  const html = `<div class="page-stack chat-page">
    <header class="page-head">
      <div class="page-head-text">
        <p class="eyebrow">Asisten AI</p>
        <h1>Tanya asisten EduCourse</h1>
        <p class="page-desc">Ceritakan tujuan belajarmu, biar asisten membantu menemukan kursus yang sesuai dari katalog.</p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-outline" id="chat-new">${icon('refresh', 17)} Percakapan baru</button>
      </div>
    </header>

    <section class="chat-panel" aria-label="Percakapan dengan asisten EduCourse">
      <div class="chat-panel-head">
        <div class="chat-identity">
          <span class="chat-avatar" aria-hidden="true">${icon('sparkles', 21)}</span>
          <div>
            <strong>Asisten EduCourse</strong>
            <span><span class="status-dot" aria-hidden="true"></span> Siap membantu memilih kursus</span>
          </div>
        </div>
        <span class="chat-ai-tag">${icon('sparkles', 13)} Ditenagai AI</span>
      </div>

      <div class="chat-log" id="chat-log" role="log" aria-live="polite" aria-relevant="additions text"></div>

      <form class="chat-composer" id="chat-form" novalidate>
        <label class="sr-only" for="chat-input">Tulis pertanyaan untuk asisten</label>
        <textarea id="chat-input" name="message" rows="1" maxlength="${MAX_LENGTH}" placeholder="Tanyakan kursus yang cocok untukmu..." autocomplete="off"></textarea>
        <div class="chat-composer-foot">
          <span class="chat-hint">Enter untuk mengirim · Shift+Enter untuk baris baru</span>
          <span class="chat-counter" id="chat-counter">0/${MAX_LENGTH}</span>
          <button type="submit" class="btn btn-primary chat-send" id="chat-send" aria-label="Kirim pesan">
            ${icon('send', 17)} <span>Kirim</span>
          </button>
        </div>
      </form>
    </section>
    <p class="chat-disclaimer">${icon('info', 14)} Asisten dapat membuat kesalahan. Periksa kembali informasi penting sebelum mengambil keputusan.</p>
  </div>`;

  function mount(pageEl) {
    const log = pageEl.querySelector('#chat-log');
    const form = pageEl.querySelector('#chat-form');
    const input = pageEl.querySelector('#chat-input');
    const sendButton = pageEl.querySelector('#chat-send');
    const counter = pageEl.querySelector('#chat-counter');
    const newButton = pageEl.querySelector('#chat-new');

    function autoGrow() {
      input.style.height = 'auto';
      const next = Math.min(input.scrollHeight, 132);
      input.style.height = `${Math.max(next, 46)}px`;
      input.style.overflowY = input.scrollHeight > 132 ? 'auto' : 'hidden';
    }

    function paint() {
      if (!ctx.isCurrent()) return;
      log.innerHTML = logHtml(user);
      log.scrollTop = log.scrollHeight;
      counter.textContent = `${input.value.length}/${MAX_LENGTH}`;
      sendButton.disabled = pending || !input.value.trim();
      newButton.disabled = pending || (!messages.length && !pendingText);
      autoGrow();
    }

    activeRefresh = paint;
    ctx.onCleanup(() => {
      if (activeRefresh === paint) activeRefresh = null;
    });

    function submitDraft() {
      if (pending) return;
      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }
      input.value = '';
      autoGrow();
      counter.textContent = `0/${MAX_LENGTH}`;
      sendButton.disabled = true;
      sendMessage(text);
    }

    ctx.on(form, 'submit', (event) => {
      event.preventDefault();
      submitDraft();
    });

    ctx.on(input, 'input', () => {
      counter.textContent = `${input.value.length}/${MAX_LENGTH}`;
      sendButton.disabled = pending || !input.value.trim();
      autoGrow();
    });

    ctx.on(input, 'keydown', (event) => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!pending) submitDraft();
    });

    ctx.on(pageEl, 'click', (event) => {
      const suggestion = event.target.closest('[data-suggestion]');
      if (suggestion) {
        if (!pending) sendMessage(suggestion.dataset.suggestion);
        return;
      }
      const retry = event.target.closest('[data-retry]');
      if (retry) {
        if (!pending && pendingText) sendMessage(pendingText, { isRetry: true });
        return;
      }
      if (event.target.closest('#chat-new')) {
        if (pending) return;
        messages = [];
        pendingText = null;
        paint();
        input.focus();
      }
    });

    paint();
    requestAnimationFrame(() => {
      if (ctx.isCurrent()) log.scrollTop = log.scrollHeight;
      input.focus({ preventScroll: true });
    });
  }

  return { html, mount };
}
