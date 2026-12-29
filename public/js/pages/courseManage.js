import { api } from '../api.js';
import {
  listLessons, listAssignments, listSubmissions, indexById, sortLessons, sortAssignments,
} from '../data.js';
import {
  icon, escapeHtml, emptyState, badge, dueBadge, busy, toast, openModal, confirmDialog,
  showAlert, clearAlert, clearFieldErrors, fieldError, toDateTimeLocal,
} from '../ui.js';
import { openCourseForm } from '../courseForm.js';

export async function manageCourseView(ctx, { course, categories }) {
  const [allLessons, allAssignments, allSubmissions] = await Promise.all([
    listLessons(), listAssignments(), listSubmissions(),
  ]);
  if (!ctx.isCurrent()) return {};

  const categoryMap = indexById(categories);
  const categoryName = categoryMap.get(Number(course.category_id))?.name || 'Tanpa kategori';
  const lessons = sortLessons((allLessons || []).filter((l) => Number(l.course_id) === Number(course.id)));
  const assignments = sortAssignments((allAssignments || []).filter((a) => Number(a.course_id) === Number(course.id)));
  const assignmentIds = new Set(assignments.map((a) => Number(a.id)));
  const submissions = (allSubmissions || []).filter((s) => assignmentIds.has(Number(s.assignment_id)));

  function countsFor(assignmentId) {
    const list = submissions.filter((s) => Number(s.assignment_id) === Number(assignmentId));
    return {
      total: list.length,
      graded: list.filter((s) => s.score !== null && s.score !== undefined).length,
    };
  }

  function lessonRow(lesson) {
    return `<article class="manage-item" data-lesson-id="${lesson.id}">
      <div class="manage-item-main">
        <span class="manage-num">${lesson.order !== null && lesson.order !== undefined ? escapeHtml(lesson.order) : '—'}</span>
        <div class="manage-item-text">
          <h3>${escapeHtml(lesson.title)}</h3>
          <p class="manage-preview">${escapeHtml(lesson.content)}</p>
        </div>
      </div>
      <div class="manage-item-actions">
        <button type="button" class="icon-btn" data-action="edit-lesson" data-id="${lesson.id}" aria-label="Edit materi ${escapeHtml(lesson.title)}" title="Edit materi">${icon('edit', 17)}</button>
        <button type="button" class="icon-btn icon-btn-danger" data-action="delete-lesson" data-id="${lesson.id}" aria-label="Hapus materi ${escapeHtml(lesson.title)}" title="Hapus materi">${icon('trash', 17)}</button>
      </div>
    </article>`;
  }

  function assignmentRow(assignment) {
    const counts = countsFor(assignment.id);
    const ungraded = counts.total - counts.graded;
    const countBadge = badge(`${counts.total} pengumpulan`, 'neutral', 'users');
    const gradingBadge = counts.total === 0
      ? ''
      : ungraded > 0
        ? badge(`${ungraded} belum dinilai`, 'warning', 'clock')
        : badge('Semua dinilai', 'success', 'check');
    return `<article class="manage-item" data-assignment-id="${assignment.id}">
      <div class="manage-item-main">
        <span class="manage-num manage-num-task">${icon('file-text', 18)}</span>
        <div class="manage-item-text">
          <h3>${escapeHtml(assignment.title)}</h3>
          <div class="task-badges">
            ${dueBadge(assignment.due_date)}
            ${countBadge}
            ${gradingBadge}
          </div>
          <p class="manage-preview">${escapeHtml(assignment.instruction)}</p>
        </div>
      </div>
      <div class="manage-item-actions">
        <a class="btn btn-outline btn-sm" href="#/submissions?assignment=${assignment.id}">${icon('award', 16)} Nilai</a>
        <button type="button" class="icon-btn" data-action="edit-assignment" data-id="${assignment.id}" aria-label="Edit tugas ${escapeHtml(assignment.title)}" title="Edit tugas">${icon('edit', 17)}</button>
        <button type="button" class="icon-btn icon-btn-danger" data-action="delete-assignment" data-id="${assignment.id}" aria-label="Hapus tugas ${escapeHtml(assignment.title)}" title="Hapus tugas">${icon('trash', 17)}</button>
      </div>
    </article>`;
  }

  const html = `<div class="page-stack">
    <a class="back-link" href="#/manage/courses">${icon('arrow-left', 16)} Kembali ke daftar kursus</a>
    <article class="course-hero course-hero-manage">
      <div class="course-hero-main">
        <div class="hero-badges">
          ${badge(categoryName, 'accent', 'tags')}
          ${badge(ctx.role === 'admin' ? 'Akses admin' : 'Kursus Anda', 'success', 'folder')}
        </div>
        <h1>${escapeHtml(course.title)}</h1>
        <p class="course-hero-desc">${escapeHtml(course.description || 'Belum ada deskripsi kursus. Tambahkan deskripsi agar siswa tahu gambaran kelas ini.')}</p>
        <div class="course-hero-meta">
          <span>${icon('book-open', 17)} ${lessons.length} materi</span>
          <span>${icon('clipboard', 17)} ${assignments.length} tugas</span>
          <span>${icon('users', 17)} ${submissions.length} pengumpulan</span>
        </div>
      </div>
      <div class="course-hero-actions">
        <button type="button" class="btn btn-outline" data-action="edit-course">${icon('edit', 17)} Edit kursus</button>
        <button type="button" class="btn btn-danger-outline" data-action="delete-course">${icon('trash', 17)} Hapus</button>
      </div>
    </article>

    <section class="panel" aria-labelledby="kelola-materi-title">
      <div class="panel-head">
        <div>
          <h2 class="panel-title" id="kelola-materi-title">Materi pembelajaran</h2>
          <p class="panel-sub">Urutkan materi agar siswa belajar secara bertahap.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="add-lesson">${icon('plus', 17)} Tambah materi</button>
      </div>
      ${lessons.length
        ? `<div class="manage-list">${lessons.map(lessonRow).join('')}</div>`
        : emptyState({
          iconName: 'book',
          title: 'Belum ada materi',
          text: 'Tambahkan materi pertama agar siswa bisa mulai belajar.',
          action: `<button type="button" class="btn btn-primary btn-sm" data-action="add-lesson">${icon('plus', 16)} Tambah materi</button>`,
        })}
    </section>

    <section class="panel" aria-labelledby="kelola-tugas-title">
      <div class="panel-head">
        <div>
          <h2 class="panel-title" id="kelola-tugas-title">Tugas</h2>
          <p class="panel-sub">Buat tugas, atur tenggat, lalu nilai pengumpulan siswa.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="add-assignment">${icon('plus', 17)} Tambah tugas</button>
      </div>
      ${assignments.length
        ? `<div class="manage-list">${assignments.map(assignmentRow).join('')}</div>`
        : emptyState({
          iconName: 'clipboard',
          title: 'Belum ada tugas',
          text: 'Tambahkan tugas agar siswa punya kesempatan berlatih dan mendapat umpan balik.',
          action: `<button type="button" class="btn btn-primary btn-sm" data-action="add-assignment">${icon('plus', 16)} Tambah tugas</button>`,
        })}
    </section>
  </div>`;

  function openLessonForm(lesson = null) {
    const editing = Boolean(lesson);
    const nextOrder = lessons.length
      ? Math.max(...lessons.map((l) => (Number.isFinite(Number(l.order)) ? Number(l.order) : 0))) + 1
      : 1;
    const content = `<form id="lesson-form" class="form-stack" novalidate>
      <div class="form-alert" role="alert" hidden></div>
      <div class="field">
        <label for="lesson-title">Judul materi</label>
        <input id="lesson-title" name="title" type="text" value="${escapeHtml(lesson?.title || '')}" placeholder="Contoh: Pengenalan REST API" maxlength="180" required data-autofocus>
        <p class="field-error" data-error-for="title" hidden></p>
      </div>
      <div class="field">
        <label for="lesson-order">Urutan <span class="label-optional">(opsional)</span></label>
        <input id="lesson-order" name="order" type="number" min="0" step="1" inputmode="numeric" value="${lesson?.order !== null && lesson?.order !== undefined ? escapeHtml(lesson.order) : (editing ? '' : nextOrder)}" placeholder="Contoh: 1">
        <p class="field-hint">Angka yang lebih kecil ditampilkan lebih dulu.</p>
        <p class="field-error" data-error-for="order" hidden></p>
      </div>
      <div class="field">
        <label for="lesson-content">Isi materi</label>
        <textarea id="lesson-content" name="content" rows="9" placeholder="Tulis penjelasan materi di sini..." required>${escapeHtml(lesson?.content || '')}</textarea>
        <p class="field-error" data-error-for="content" hidden></p>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn btn-primary">${editing ? 'Simpan perubahan' : 'Tambah materi'}</button>
      </div>
    </form>`;

    const modal = openModal({
      title: editing ? 'Edit materi' : 'Materi baru',
      subtitle: editing ? 'Perbarui judul, urutan, atau isi materi.' : 'Tambahkan bahan bacaan untuk siswa.',
      content,
      size: 'lg',
    });
    const form = modal.body.querySelector('#lesson-form');
    const alertBox = form.querySelector('.form-alert');
    const submit = form.querySelector('button[type="submit"]');
    modal.body.querySelector('[data-close]')?.addEventListener('click', modal.close);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAlert(alertBox);
      clearFieldErrors(form);
      const title = form.elements.title.value.trim();
      const contentValue = form.elements.content.value.trim();
      const rawOrder = form.elements.order.value.trim();
      let order = null;
      let valid = true;
      if (!title) { fieldError(form, 'title', 'Judul materi wajib diisi.'); valid = false; }
      if (!contentValue) { fieldError(form, 'content', 'Isi materi wajib diisi.'); valid = false; }
      if (rawOrder !== '') {
        order = Number(rawOrder);
        if (!Number.isInteger(order) || order < 0) {
          fieldError(form, 'order', 'Urutan harus bilangan bulat 0 atau lebih.');
          valid = false;
        }
      }
      if (!valid) return;

      const payload = { title, content: contentValue, order };
      if (!editing) payload.course_id = Number(course.id);
      busy(submit, true, editing ? 'Menyimpan...' : 'Menambahkan...');
      try {
        if (editing) await api(`/lessons/${lesson.id}`, { method: 'PUT', body: payload });
        else await api('/lessons', { method: 'POST', body: payload });
        if (!ctx.isCurrent()) return;
        toast(editing ? 'Materi berhasil diperbarui.' : 'Materi baru berhasil ditambahkan.', 'success');
        modal.close();
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (!ctx.isCurrent()) return;
        showAlert(alertBox, err.message, 'error');
      } finally {
        busy(submit, false);
      }
    });
  }

  function openAssignmentForm(assignment = null) {
    const editing = Boolean(assignment);
    const content = `<form id="assignment-form" class="form-stack" novalidate>
      <div class="form-alert" role="alert" hidden></div>
      <div class="field">
        <label for="assignment-title">Judul tugas</label>
        <input id="assignment-title" name="title" type="text" value="${escapeHtml(assignment?.title || '')}" placeholder="Contoh: Membuat endpoint CRUD" maxlength="180" required data-autofocus>
        <p class="field-error" data-error-for="title" hidden></p>
      </div>
      <div class="field">
        <label for="assignment-due">Tenggat pengumpulan <span class="label-optional">(opsional)</span></label>
        <input id="assignment-due" name="due_date" type="datetime-local" value="${toDateTimeLocal(assignment?.due_date)}">
        <p class="field-hint">Kosongkan jika tugas tidak memiliki tenggat.</p>
        <p class="field-error" data-error-for="due_date" hidden></p>
      </div>
      <div class="field">
        <label for="assignment-instruction">Instruksi tugas</label>
        <textarea id="assignment-instruction" name="instruction" rows="7" placeholder="Jelaskan apa yang harus dikerjakan siswa..." required>${escapeHtml(assignment?.instruction || '')}</textarea>
        <p class="field-error" data-error-for="instruction" hidden></p>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn btn-primary">${editing ? 'Simpan perubahan' : 'Tambah tugas'}</button>
      </div>
    </form>`;

    const modal = openModal({
      title: editing ? 'Edit tugas' : 'Tugas baru',
      subtitle: editing ? 'Perbarui detail tugas atau tenggatnya.' : 'Berikan tugas yang jelas untuk siswa.',
      content,
      size: 'lg',
    });
    const form = modal.body.querySelector('#assignment-form');
    const alertBox = form.querySelector('.form-alert');
    const submit = form.querySelector('button[type="submit"]');
    modal.body.querySelector('[data-close]')?.addEventListener('click', modal.close);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAlert(alertBox);
      clearFieldErrors(form);
      const title = form.elements.title.value.trim();
      const instruction = form.elements.instruction.value.trim();
      const rawDue = form.elements.due_date.value.trim();
      let dueDate = null;
      let valid = true;
      if (!title) { fieldError(form, 'title', 'Judul tugas wajib diisi.'); valid = false; }
      if (!instruction) { fieldError(form, 'instruction', 'Instruksi tugas wajib diisi.'); valid = false; }
      if (rawDue) {
        const parsed = new Date(rawDue);
        if (Number.isNaN(parsed.getTime())) {
          fieldError(form, 'due_date', 'Tanggal tenggat tidak valid.');
          valid = false;
        } else {
          dueDate = parsed.toISOString();
        }
      }
      if (!valid) return;

      const payload = { title, instruction, due_date: dueDate };
      if (!editing) payload.course_id = Number(course.id);
      busy(submit, true, editing ? 'Menyimpan...' : 'Menambahkan...');
      try {
        if (editing) await api(`/assignments/${assignment.id}`, { method: 'PUT', body: payload });
        else await api('/assignments', { method: 'POST', body: payload });
        if (!ctx.isCurrent()) return;
        toast(editing ? 'Tugas berhasil diperbarui.' : 'Tugas baru berhasil ditambahkan.', 'success');
        modal.close();
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (!ctx.isCurrent()) return;
        showAlert(alertBox, err.message, 'error');
      } finally {
        busy(submit, false);
      }
    });
  }

  async function deleteCourse() {
    const ok = await confirmDialog({
      title: 'Hapus kursus ini?',
      message: `Kursus "${course.title}" beserta seluruh materi dan tugas di dalamnya akan dihapus permanen.`,
      confirmLabel: 'Hapus kursus',
    });
    if (!ok || !ctx.isCurrent()) return;
    try {
      await api(`/courses/${course.id}`, { method: 'DELETE' });
      if (!ctx.isCurrent()) return;
      toast('Kursus berhasil dihapus.', 'success');
      ctx.navigate('#/manage/courses');
    } catch (err) {
      if (ctx.isCurrent()) toast(err.message, 'error');
    }
  }

  async function deleteLesson(lesson) {
    const ok = await confirmDialog({
      title: 'Hapus materi ini?',
      message: `Materi "${lesson.title}" akan dihapus permanen dari kursus.`,
      confirmLabel: 'Hapus materi',
    });
    if (!ok || !ctx.isCurrent()) return;
    try {
      await api(`/lessons/${lesson.id}`, { method: 'DELETE' });
      if (!ctx.isCurrent()) return;
      toast('Materi berhasil dihapus.', 'success');
      ctx.reload({ preserveScroll: true });
    } catch (err) {
      if (ctx.isCurrent()) toast(err.message, 'error');
    }
  }

  async function deleteAssignment(assignment) {
    const counts = countsFor(assignment.id);
    const extra = counts.total
      ? ` Sebanyak ${counts.total} pengumpulan untuk tugas ini juga akan terhapus.`
      : '';
    const ok = await confirmDialog({
      title: 'Hapus tugas ini?',
      message: `Tugas "${assignment.title}" akan dihapus permanen.${extra}`,
      confirmLabel: 'Hapus tugas',
    });
    if (!ok || !ctx.isCurrent()) return;
    try {
      await api(`/assignments/${assignment.id}`, { method: 'DELETE' });
      if (!ctx.isCurrent()) return;
      toast('Tugas berhasil dihapus.', 'success');
      ctx.reload({ preserveScroll: true });
    } catch (err) {
      if (ctx.isCurrent()) toast(err.message, 'error');
    }
  }

  function mount(pageEl) {
    ctx.on(pageEl, 'click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'edit-course') {
        openCourseForm({
          course,
          categories,
          isAdmin: ctx.role === 'admin',
          isCurrent: () => ctx.isCurrent(),
          onSaved: () => ctx.reload({ preserveScroll: true }),
        });
      } else if (action === 'delete-course') {
        deleteCourse();
      } else if (action === 'add-lesson') {
        openLessonForm(null);
      } else if (action === 'edit-lesson') {
        const lesson = lessons.find((l) => Number(l.id) === Number(button.dataset.id));
        if (lesson) openLessonForm(lesson);
      } else if (action === 'delete-lesson') {
        const lesson = lessons.find((l) => Number(l.id) === Number(button.dataset.id));
        if (lesson) deleteLesson(lesson);
      } else if (action === 'add-assignment') {
        openAssignmentForm(null);
      } else if (action === 'edit-assignment') {
        const assignment = assignments.find((a) => Number(a.id) === Number(button.dataset.id));
        if (assignment) openAssignmentForm(assignment);
      } else if (action === 'delete-assignment') {
        const assignment = assignments.find((a) => Number(a.id) === Number(button.dataset.id));
        if (assignment) deleteAssignment(assignment);
      }
    });
  }

  return { html, mount };
}
