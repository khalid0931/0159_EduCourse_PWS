import { api } from './api.js';
import {
  openModal, escapeHtml, busy, toast, showAlert, clearAlert, clearFieldErrors, fieldError,
} from './ui.js';

export function openCourseForm({ course = null, categories = [], onSaved, isAdmin = false, isCurrent = () => true }) {
  const editing = Boolean(course);
  const hasCategories = categories.length > 0;
  const options = categories.map((cat) => (
    `<option value="${cat.id}" ${Number(course?.category_id) === Number(cat.id) ? 'selected' : ''}>${escapeHtml(cat.name)}</option>`
  )).join('');

  const content = `
    ${!hasCategories ? `<div class="form-notice">
      <strong>Belum ada kategori.</strong>
      <span>${isAdmin
        ? 'Buat kategori terlebih dahulu sebelum menambahkan kursus. <a href="#/categories">Buka halaman kategori</a>.'
        : 'Minta admin menambahkan kategori terlebih dahulu, lalu kembali ke halaman ini.'}</span>
    </div>` : ''}
    <form id="course-form" class="form-stack" novalidate>
      <div class="form-alert" role="alert" hidden></div>
      <div class="field">
        <label for="course-title">Judul kursus</label>
        <input id="course-title" name="title" type="text" value="${escapeHtml(course?.title || '')}" placeholder="Contoh: Dasar Pemrograman Backend" maxlength="160" required data-autofocus>
        <p class="field-error" data-error-for="title" hidden></p>
      </div>
      <div class="field">
        <label for="course-category">Kategori</label>
        <select id="course-category" name="category_id" required ${!hasCategories ? 'disabled' : ''}>
          <option value="" ${!course?.category_id ? 'selected' : ''} disabled>Pilih kategori</option>
          ${options}
        </select>
        <p class="field-error" data-error-for="category_id" hidden></p>
      </div>
      <div class="field">
        <label for="course-description">Deskripsi <span class="label-optional">(opsional)</span></label>
        <textarea id="course-description" name="description" rows="5" placeholder="Ceritakan gambaran singkat kursus ini...">${escapeHtml(course?.description || '')}</textarea>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn btn-primary" ${!hasCategories ? 'disabled' : ''}>${editing ? 'Simpan perubahan' : 'Buat kursus'}</button>
      </div>
    </form>`;

  const modal = openModal({
    title: editing ? 'Edit kursus' : 'Kursus baru',
    subtitle: editing ? 'Perbarui informasi dasar kursus.' : 'Isi informasi dasar, materi dan tugas bisa ditambahkan setelahnya.',
    content,
    size: 'md',
  });

  const form = modal.body.querySelector('#course-form');
  const alertBox = form.querySelector('.form-alert');
  const submit = form.querySelector('button[type="submit"]');

  modal.body.querySelector('[data-close]')?.addEventListener('click', modal.close);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAlert(alertBox);
    clearFieldErrors(form);
    const title = form.elements.title.value.trim();
    const categoryId = Number(form.elements.category_id.value);
    const description = form.elements.description.value.trim();
    let valid = true;
    if (!title) { fieldError(form, 'title', 'Judul kursus wajib diisi.'); valid = false; }
    if (!hasCategories || !categoryId) { fieldError(form, 'category_id', 'Pilih kategori terlebih dahulu.'); valid = false; }
    if (!valid) return;

    const payload = { title, description, category_id: categoryId };
    busy(submit, true, editing ? 'Menyimpan...' : 'Membuat...');
    try {
      const result = editing
        ? await api(`/courses/${course.id}`, { method: 'PUT', body: payload })
        : await api('/courses', { method: 'POST', body: payload });
      if (!isCurrent()) return;
      toast(editing ? 'Perubahan kursus disimpan.' : 'Kursus baru berhasil dibuat.', 'success');
      modal.close();
      onSaved?.(result);
    } catch (err) {
      if (isCurrent()) showAlert(alertBox, err.message, 'error');
    } finally {
      busy(submit, false);
    }
  });

  return modal;
}
