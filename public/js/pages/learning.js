import { api } from '../api.js';
import {
  listMyCourses, listCategories, listLessons, listAssignments, listSubmissions,
  indexById, sortLessons, sortAssignments, itemDate,
} from '../data.js';
import {
  pageHeader, icon, escapeHtml, emptyState, badge, dueBadge, busy, toast,
  showAlert, clearAlert, clearFieldErrors, fieldError,
} from '../ui.js';

function coverClass(id) {
  const tones = ['cover-1', 'cover-2', 'cover-3', 'cover-4'];
  return tones[(Number(id) || 0) % tones.length];
}

export async function myCoursesPage(ctx) {
  const [myCourses, categories, lessons, assignments, submissions] = await Promise.all([
    listMyCourses(), listCategories(), listLessons(), listAssignments(), listSubmissions(),
  ]);
  const courses = myCourses || [];
  const categoryMap = indexById(categories);
  const courseIds = new Set(courses.map((c) => Number(c.id)));
  const enrollmentLessons = (lessons || []).filter((l) => courseIds.has(Number(l.course_id)));
  const enrollmentTasks = (assignments || []).filter((a) => courseIds.has(Number(a.course_id)));
  const taskIds = new Set(enrollmentTasks.map((a) => Number(a.id)));
  const submittedIds = new Set((submissions || [])
    .filter((s) => taskIds.has(Number(s.assignment_id)))
    .map((s) => Number(s.assignment_id)));

  const header = pageHeader({
    eyebrow: 'Ruang Belajar',
    title: 'Kursus saya',
    description: 'Lanjutkan materi dan selesaikan tugas dari kursus yang sudah kamu ikuti.',
    actions: `<a class="btn btn-outline" href="#/courses">${icon('book-open', 18)} Jelajahi katalog</a>`,
  });

  if (!courses.length) {
    return {
      html: `<div class="page-stack">${header}${emptyState({
        iconName: 'book',
        title: 'Belum ada kursus yang diikuti',
        text: 'Temukan kursus yang sesuai minatmu, lalu daftar untuk mulai belajar.',
        action: `<a class="btn btn-primary" href="#/courses">${icon('book-open', 18)} Jelajahi katalog</a>`,
      })}</div>`,
    };
  }

  const cards = courses.map((course) => {
    const categoryName = categoryMap.get(Number(course.category_id))?.name || 'Tanpa kategori';
    const courseTasks = enrollmentTasks.filter((a) => Number(a.course_id) === Number(course.id));
    const submitted = courseTasks.filter((a) => submittedIds.has(Number(a.id))).length;
    const lessonCount = enrollmentLessons.filter((l) => Number(l.course_id) === Number(course.id)).length;
    const percent = courseTasks.length ? Math.round((submitted / courseTasks.length) * 100) : 0;
    const progress = courseTasks.length
      ? `<div class="progress-block">
          <div class="progress-head"><span>Progres tugas</span><strong>${submitted}/${courseTasks.length} terkumpul</strong></div>
          <div class="progress-track" role="progressbar" aria-label="Tugas terkumpul" aria-valuemin="0" aria-valuemax="${courseTasks.length}" aria-valuenow="${submitted}">
            <span style="width:${percent}%"></span>
          </div>
        </div>`
      : '<p class="course-progress-note">Belum ada tugas untuk kursus ini.</p>';
    return `<a class="course-card" href="#/courses/${course.id}">
      <div class="course-cover ${coverClass(course.id)}">
        <span class="course-cover-cat">${icon('tags', 14)} ${escapeHtml(categoryName)}</span>
        <span class="course-cover-icon">${icon('book-open', 28)}</span>
      </div>
      <div class="course-card-body">
        <h3>${escapeHtml(course.title)}</h3>
        <p class="course-desc">${escapeHtml(course.description || 'Belum ada deskripsi untuk kursus ini.')}</p>
        <p class="course-meta-line">${icon('book', 15)} ${lessonCount} materi ${icon('clipboard', 15)} ${courseTasks.length} tugas</p>
        ${progress}
        <div class="course-card-foot">
          <span class="course-cat">${icon('check', 14)} Terdaftar</span>
          <span class="course-link">Lanjut belajar ${icon('arrow-right', 16)}</span>
        </div>
      </div>
    </a>`;
  }).join('');

  return { html: `<div class="page-stack">${header}<div class="course-grid">${cards}</div></div>` };
}

function studentTaskHtml(task, submission) {
  const hasSubmission = Boolean(submission);
  const graded = hasSubmission && submission.score !== null && submission.score !== undefined;
  const statusBadge = hasSubmission
    ? (graded ? badge(`Nilai ${submission.score}/100`, 'success', 'award') : badge('Sudah dikumpulkan', 'success', 'check'))
    : badge('Belum dikumpulkan', 'warning', 'clock');

  return `<article class="task-card${hasSubmission ? ' is-submitted' : ''}" data-task-id="${task.id}">
    <div class="task-head">
      <h3>${escapeHtml(task.title)}</h3>
      <div class="task-badges">
        ${dueBadge(task.due_date, { submitted: hasSubmission })}
        ${statusBadge}
      </div>
    </div>
    <div class="task-instruction">
      <p class="task-label">Instruksi</p>
      <p class="prose">${escapeHtml(task.instruction)}</p>
    </div>
    ${hasSubmission ? `<div class="submission-box">
      <div class="submission-box-head">
        <span>Jawaban Anda</span>
        <span class="submission-date">${escapeHtml(itemDate(submission) ? `Dikumpulkan ${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(itemDate(submission)))}` : '')}</span>
      </div>
      <p class="submission-answer">${escapeHtml(submission.answer)}</p>
      <button type="button" class="btn btn-outline btn-sm" data-toggle-edit>${icon('edit', 16)} Ubah jawaban</button>
    </div>` : ''}
    <form class="form-stack submit-form" data-assignment-id="${task.id}" data-submission-id="${submission?.id || ''}" ${hasSubmission ? 'hidden' : ''} novalidate>
      <div class="form-alert" role="alert" hidden></div>
      <div class="field">
        <label class="sr-only" for="answer-${task.id}">Jawaban untuk ${escapeHtml(task.title)}</label>
        <textarea id="answer-${task.id}" name="answer" rows="4" placeholder="Tulis jawaban Anda di sini..." required>${escapeHtml(submission?.answer || '')}</textarea>
        <p class="field-error" data-error-for="answer" hidden></p>
      </div>
      <div class="form-actions">
        ${hasSubmission ? '<button type="button" class="btn btn-ghost btn-sm" data-cancel-edit>Batal</button>' : ''}
        <button type="submit" class="btn btn-primary btn-sm">${icon('send', 16)} ${hasSubmission ? 'Simpan perubahan' : 'Kumpulkan tugas'}</button>
      </div>
    </form>
  </article>`;
}

export async function learningCourseView(ctx, { course, categories }) {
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
  const submissionByAssignment = new Map(submissions.map((s) => [Number(s.assignment_id), s]));

  const header = `<a class="back-link" href="#/my-courses">${icon('arrow-left', 16)} Kembali ke kursus saya</a>
    <article class="course-hero course-hero-learning">
      <div class="course-hero-main">
        <div class="hero-badges">
          ${badge(categoryName, 'accent', 'tags')}
          ${badge('Terdaftar', 'success', 'check')}
        </div>
        <h1>${escapeHtml(course.title)}</h1>
        <p class="course-hero-desc">${escapeHtml(course.description || 'Belum ada deskripsi untuk kursus ini.')}</p>
        <div class="course-hero-meta">
          <span>${icon('book-open', 17)} ${lessons.length} materi</span>
          <span>${icon('clipboard', 17)} ${assignments.length} tugas</span>
        </div>
      </div>
    </article>`;

  const lessonsHtml = lessons.length
    ? `<div class="lesson-list">
        ${lessons.map((lesson, index) => `<details class="lesson-item" ${index === 0 ? 'open' : ''}>
          <summary>
            <span class="lesson-num">${String(index + 1).padStart(2, '0')}</span>
            <span class="lesson-title">${escapeHtml(lesson.title)}</span>
            <span class="lesson-meta">${lesson.order !== null && lesson.order !== undefined ? `Urutan ${escapeHtml(lesson.order)}` : 'Materi'}</span>
            ${icon('chevron-down', 18, 'lesson-chevron')}
          </summary>
          <div class="lesson-content"><p class="prose">${escapeHtml(lesson.content)}</p></div>
        </details>`).join('')}
      </div>`
    : emptyState({
      iconName: 'book',
      title: 'Belum ada materi',
      text: 'Instruktur belum menambahkan materi untuk kursus ini. Cek kembali nanti, ya.',
    });

  const tasksHtml = assignments.length
    ? `<div class="task-list">${assignments.map((task) => studentTaskHtml(task, submissionByAssignment.get(Number(task.id)))).join('')}</div>`
    : emptyState({
      iconName: 'clipboard',
      title: 'Belum ada tugas',
      text: 'Tugas yang diberikan instruktur akan muncul di sini.',
    });

  const html = `<div class="page-stack">
    ${header}
    <div class="learn-layout">
      <section class="panel learn-lessons" aria-labelledby="materi-title">
        <div class="panel-head">
          <div>
            <h2 class="panel-title" id="materi-title">Materi pembelajaran</h2>
            <p class="panel-sub">Buka setiap bagian untuk membaca materinya.</p>
          </div>
        </div>
        ${lessonsHtml}
      </section>
      <aside class="panel learn-tasks" aria-labelledby="tugas-title">
        <div class="panel-head">
          <div>
            <h2 class="panel-title" id="tugas-title">Tugas kelas</h2>
            <p class="panel-sub">Kumpulkan jawaban sebelum tenggat berakhir.</p>
          </div>
        </div>
        ${tasksHtml}
      </aside>
    </div>
  </div>`;

  function mount(pageEl) {
    const page = pageEl;

    ctx.on(page, 'click', (event) => {
      const toggle = event.target.closest('[data-toggle-edit]');
      if (toggle) {
        const card = toggle.closest('.task-card');
        if (!card) return;
        const box = card.querySelector('.submission-box');
        const form = card.querySelector('.submit-form');
        if (!form) return;
        const textarea = form.querySelector('textarea[name="answer"]');
        if (form.dataset.initialAnswer === undefined) form.dataset.initialAnswer = textarea.value;
        if (box) box.hidden = true;
        form.hidden = false;
        clearAlert(form.querySelector('.form-alert'));
        clearFieldErrors(form);
        textarea?.focus();
        return;
      }
      const cancel = event.target.closest('[data-cancel-edit]');
      if (cancel) {
        const card = cancel.closest('.task-card');
        const box = card?.querySelector('.submission-box');
        const form = card?.querySelector('.submit-form');
        if (!form) return;
        const textarea = form.querySelector('textarea[name="answer"]');
        if (textarea && form.dataset.initialAnswer !== undefined) textarea.value = form.dataset.initialAnswer;
        clearAlert(form.querySelector('.form-alert'));
        clearFieldErrors(form);
        form.hidden = true;
        if (box) box.hidden = false;
      }
    });

    ctx.on(page, 'input', (event) => {
      const field = event.target.closest('.submit-form textarea[name="answer"]');
      if (!field) return;
      const form = field.closest('form');
      if (field.value.trim()) fieldError(form, 'answer', '');
    });

    ctx.on(page, 'submit', async (event) => {
      const form = event.target.closest('.submit-form');
      if (!form) return;
      event.preventDefault();
      clearAlert(form.querySelector('.form-alert'));
      clearFieldErrors(form);
      const textarea = form.querySelector('textarea[name="answer"]');
      const answer = textarea.value.trim();
      if (!answer) {
        fieldError(form, 'answer', 'Jawaban wajib diisi sebelum dikumpulkan.');
        textarea.focus();
        return;
      }
      const assignmentId = Number(form.dataset.assignmentId);
      const submissionId = form.dataset.submissionId ? Number(form.dataset.submissionId) : null;
      const submit = form.querySelector('button[type="submit"]');
      busy(submit, true, submissionId ? 'Menyimpan...' : 'Mengumpulkan...');
      try {
        if (submissionId) {
          await api(`/submissions/${submissionId}`, { method: 'PUT', body: { answer } });
        } else {
          await api('/submissions', { method: 'POST', body: { assignment_id: assignmentId, answer } });
        }
        if (!ctx.isCurrent()) return;
        toast(submissionId ? 'Jawaban berhasil diperbarui.' : 'Tugas berhasil dikumpulkan.', 'success');
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (!ctx.isCurrent()) return;
        if (err.status === 409) {
          toast('Anda sudah mengumpulkan tugas ini. Memuat data terbaru...', 'info');
          ctx.reload({ preserveScroll: true });
          return;
        }
        showAlert(form.querySelector('.form-alert'), err.message, 'error');
      } finally {
        busy(submit, false);
      }
    });
  }

  return { html, mount };
}
