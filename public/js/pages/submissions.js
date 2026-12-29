import { api } from '../api.js';
import {
  listAssignments, listCourses, listMyCourses, listSubmissions, indexById,
  sortByNewest, itemDate,
} from '../data.js';
import {
  pageHeader, icon, escapeHtml, emptyState, scoreBadge, formatDate, busy, toast,
  confirmDialog, showAlert, clearAlert, clearFieldErrors, fieldError,
} from '../ui.js';

function studentSubmissionsPage(ctx, { submissions, assignments, myCourses }) {
  const assignmentMap = indexById(assignments);
  const courseMap = indexById(myCourses);
  const list = sortByNewest(submissions);

  const header = pageHeader({
    eyebrow: 'Ruang Belajar',
    title: 'Tugas saya',
    description: 'Semua tugas yang sudah kamu kumpulkan beserta status penilaiannya.',
    actions: `<a class="btn btn-outline" href="#/my-courses">${icon('book', 18)} Kursus saya</a>`,
  });

  if (!list.length) {
    return {
      html: `<div class="page-stack">${header}${emptyState({
        iconName: 'file-text',
        title: 'Belum ada tugas yang dikumpulkan',
        text: 'Buka kursus yang kamu ikuti, lalu kumpulkan jawaban tugas pertamamu.',
        action: `<a class="btn btn-primary" href="#/my-courses">${icon('book', 18)} Buka kursus saya</a>
          <a class="btn btn-outline" href="#/courses">Jelajahi katalog</a>`,
      })}</div>`,
    };
  }

  const cards = list.map((sub) => {
    const task = assignmentMap.get(Number(sub.assignment_id));
    const course = task ? courseMap.get(Number(task.course_id)) : null;
    return `<article class="submission-card">
      <div class="submission-card-head">
        <div>
          <h3>${escapeHtml(task?.title || `Tugas #${sub.assignment_id}`)}</h3>
          <p class="grade-meta">${course ? `${escapeHtml(course.title)} · ` : ''}Dikumpulkan ${escapeHtml(formatDate(itemDate(sub)))}</p>
        </div>
        ${scoreBadge(sub.score)}
      </div>
      <div class="grade-answer">
        <p class="task-label">Jawaban Anda</p>
        <p class="submission-answer">${escapeHtml(sub.answer)}</p>
      </div>
      ${task ? `<div class="submission-card-foot">
        <a class="btn btn-outline btn-sm" href="#/courses/${task.course_id}">${icon('book-open', 16)} Buka kursus untuk mengubah jawaban</a>
      </div>` : ''}
    </article>`;
  }).join('');

  return { html: `<div class="page-stack">${header}<div class="submission-list">${cards}</div></div>` };
}

function staffSubmissionsPage(ctx, { submissions, assignments, courses }) {
  const { role } = ctx;
  const assignmentMap = indexById(assignments);
  const courseMap = indexById(courses);
  const sortedAssignments = [...assignments].sort((a, b) => Number(a.id) - Number(b.id));
  const rawFilter = ctx.query.get('assignment');
  const filterId = rawFilter && /^\d+$/.test(rawFilter) && assignmentMap.has(Number(rawFilter))
    ? Number(rawFilter)
    : null;
  const baseList = sortByNewest(submissions)
    .filter((sub) => !filterId || Number(sub.assignment_id) === filterId);

  const header = pageHeader({
    eyebrow: role === 'admin' ? 'Manajemen Penilaian' : 'Ruang Mengajar',
    title: 'Penilaian',
    description: role === 'admin'
      ? 'Lihat seluruh pengumpulan tugas dari semua kursus dan berikan nilai 0–100.'
      : 'Periksa jawaban siswa pada kursus Anda dan berikan nilai 0–100.',
    actions: role === 'admin'
      ? `<a class="btn btn-outline" href="#/manage/courses">${icon('folder', 18)} Kelola kursus</a>`
      : `<a class="btn btn-outline" href="#/manage/courses">${icon('folder', 18)} Kursus saya</a>`,
  });

  if (!assignments.length) {
    return {
      html: `<div class="page-stack">${header}${emptyState({
        iconName: 'clipboard',
        title: 'Belum ada tugas',
        text: role === 'admin'
          ? 'Tambahkan tugas di dalam kursus terlebih dahulu untuk mulai menerima pengumpulan.'
          : 'Buat tugas di kursus Anda terlebih dahulu agar siswa dapat mengumpulkan jawaban.',
        action: `<a class="btn btn-primary" href="#/manage/courses">${icon('folder', 18)} Buka kelola kursus</a>`,
      })}</div>`,
    };
  }

  const selectedTask = filterId ? assignmentMap.get(filterId) : null;
  const toolbar = `<div class="toolbar">
      <div class="select-box select-box-wide">
        <label class="sr-only" for="submission-assignment">Filter tugas</label>
        <select id="submission-assignment">
          <option value="">Semua tugas (${submissions.length} pengumpulan)</option>
          ${sortedAssignments.map((task) => {
            const course = courseMap.get(Number(task.course_id));
            const count = submissions.filter((s) => Number(s.assignment_id) === Number(task.id)).length;
            return `<option value="${task.id}" ${filterId === Number(task.id) ? 'selected' : ''}>${escapeHtml(task.title)}${course ? ` — ${escapeHtml(course.title)}` : ''} (${count})</option>`;
          }).join('')}
        </select>
      </div>
      <div class="search-box">
        ${icon('search', 18)}
        <label class="sr-only" for="submission-search">Cari pengumpulan</label>
        <input id="submission-search" type="search" placeholder="Cari ID siswa atau jawaban..." autocomplete="off">
      </div>
      <p class="toolbar-count" id="submission-count" aria-live="polite"></p>
    </div>`;

  function gradeCard(sub) {
    const task = assignmentMap.get(Number(sub.assignment_id));
    const course = task ? courseMap.get(Number(task.course_id)) : null;
    const graded = sub.score !== null && sub.score !== undefined;
    return `<article class="grade-card" data-submission-card="${sub.id}">
      <div class="grade-head">
        <div class="grade-head-main">
          <span class="grade-avatar" aria-hidden="true">${icon('users', 19)}</span>
          <div>
            <h3>${escapeHtml(task?.title || `Tugas #${sub.assignment_id}`)}</h3>
            <p class="grade-meta">Siswa #${escapeHtml(sub.student_id)}${course ? ` · ${escapeHtml(course.title)}` : ''} · Dikumpulkan ${escapeHtml(formatDate(itemDate(sub)))}</p>
          </div>
        </div>
        ${scoreBadge(sub.score)}
      </div>
      <div class="grade-answer">
        <p class="task-label">Jawaban siswa</p>
        <p class="submission-answer">${escapeHtml(sub.answer)}</p>
      </div>
      <form class="grade-form" data-submission-id="${sub.id}" novalidate>
        <div class="form-alert" role="alert" hidden></div>
        <div class="grade-controls">
          <div class="field field-inline">
            <label for="score-${sub.id}">Nilai (0–100)</label>
            <input id="score-${sub.id}" name="score" type="number" min="0" max="100" step="1" inputmode="numeric" value="${graded ? escapeHtml(sub.score) : ''}" placeholder="Belum dinilai" required>
            <p class="field-error" data-error-for="score" hidden></p>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">${icon('check', 16)} ${graded ? 'Perbarui nilai' : 'Simpan nilai'}</button>
          ${role === 'admin' ? `<button type="button" class="btn btn-danger-outline btn-sm" data-delete-submission="${sub.id}">${icon('trash', 15)} Hapus</button>` : ''}
        </div>
      </form>
    </article>`;
  }

  function emptyForFilter() {
    if (filterId) {
      return emptyState({
        iconName: 'clipboard',
        title: 'Belum ada pengumpulan untuk tugas ini',
        text: 'Siswa belum mengumpulkan jawaban untuk tugas yang dipilih.',
        action: '<button type="button" class="btn btn-outline btn-sm" data-reset-filter>Tampilkan semua pengumpulan</button>',
      });
    }
    return emptyState({
      iconName: 'clipboard',
      title: 'Belum ada pengumpulan',
      text: 'Pengumpulan tugas dari siswa akan muncul di sini setelah mereka mengirim jawaban.',
    });
  }

  const html = `<div class="page-stack">
    ${header}
    ${toolbar}
    <div id="submission-list" class="submission-list">${baseList.length ? baseList.map(gradeCard).join('') : emptyForFilter()}</div>
  </div>`;

  function mount(pageEl) {
    const listEl = pageEl.querySelector('#submission-list');
    const selectEl = pageEl.querySelector('#submission-assignment');
    const searchEl = pageEl.querySelector('#submission-search');
    const countEl = pageEl.querySelector('#submission-count');

    function refreshList() {
      const q = searchEl.value.trim().toLowerCase();
      const filtered = baseList.filter((sub) => {
        if (!q) return true;
        const task = assignmentMap.get(Number(sub.assignment_id));
        const haystack = `${sub.student_id || ''} ${sub.answer || ''} ${task?.title || ''}`.toLowerCase();
        return haystack.includes(q);
      });
      countEl.textContent = `${filtered.length} dari ${baseList.length} pengumpulan`;
      listEl.innerHTML = filtered.length
        ? filtered.map(gradeCard).join('')
        : emptyState({
          iconName: 'search',
          title: 'Pengumpulan tidak ditemukan',
          text: 'Coba kata kunci lain untuk mencari ID siswa atau isi jawaban.',
        });
    }

    ctx.on(searchEl, 'input', refreshList);
    ctx.on(selectEl, 'change', () => {
      const value = selectEl.value;
      ctx.navigate(value ? `#/submissions?assignment=${encodeURIComponent(value)}` : '#/submissions');
    });
    ctx.on(pageEl, 'click', async (event) => {
      if (event.target.closest('[data-reset-filter]')) {
        ctx.navigate('#/submissions');
        return;
      }
      const deleteButton = event.target.closest('[data-delete-submission]');
      if (!deleteButton) return;
      const id = Number(deleteButton.dataset.deleteSubmission);
      const sub = submissions.find((item) => Number(item.id) === id);
      if (!sub) return;
      const task = assignmentMap.get(Number(sub.assignment_id));
      const ok = await confirmDialog({
        title: 'Hapus pengumpulan ini?',
        message: `Jawaban siswa #${sub.student_id} untuk tugas "${task?.title || `#${sub.assignment_id}`}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
        confirmLabel: 'Hapus pengumpulan',
      });
      if (!ok || !ctx.isCurrent()) return;
      try {
        await api(`/submissions/${id}`, { method: 'DELETE' });
        if (!ctx.isCurrent()) return;
        toast('Pengumpulan berhasil dihapus.', 'success');
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (ctx.isCurrent()) toast(err.message, 'error');
      }
    });

    ctx.on(pageEl, 'submit', async (event) => {
      const form = event.target.closest('.grade-form');
      if (!form) return;
      event.preventDefault();
      clearAlert(form.querySelector('.form-alert'));
      clearFieldErrors(form);
      const raw = form.elements.score.value.trim();
      const score = Number(raw);
      if (raw === '') {
        fieldError(form, 'score', 'Nilai wajib diisi.');
        form.elements.score.focus();
        return;
      }
      if (!Number.isInteger(score) || score < 0 || score > 100) {
        fieldError(form, 'score', 'Nilai harus bilangan bulat antara 0 sampai 100.');
        form.elements.score.focus();
        return;
      }
      const id = Number(form.dataset.submissionId);
      const submit = form.querySelector('button[type="submit"]');
      busy(submit, true, 'Menyimpan...');
      try {
        await api(`/submissions/${id}`, { method: 'PUT', body: { score } });
        if (!ctx.isCurrent()) return;
        toast('Nilai berhasil disimpan.', 'success');
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (!ctx.isCurrent()) return;
        const box = form.querySelector('.form-alert');
        if (err.status === 400) {
          showAlert(box, err.message, 'error');
          fieldError(form, 'score', 'Periksa kembali nilai yang dimasukkan (0–100).');
        } else {
          showAlert(box, err.message, 'error');
        }
      } finally {
        busy(submit, false);
      }
    });

    refreshList();
    if (selectedTask && searchEl) searchEl.placeholder = `Cari siswa atau jawaban untuk "${selectedTask.title}"...`;
  }

  return { html, mount };
}

export async function submissionsPage(ctx) {
  const { role } = ctx;
  if (role === 'student') {
    const [submissions, assignments, myCourses] = await Promise.all([
      listSubmissions(), listAssignments(), listMyCourses(),
    ]);
    return studentSubmissionsPage(ctx, { submissions: submissions || [], assignments: assignments || [], myCourses: myCourses || [] });
  }
  const [submissions, assignments, courses] = await Promise.all([
    listSubmissions(), listAssignments(), listCourses(),
  ]);
  return staffSubmissionsPage(ctx, {
    submissions: submissions || [],
    assignments: assignments || [],
    courses: courses || [],
  });
}
