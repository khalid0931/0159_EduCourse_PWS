import {
  listMyCourses, listAssignments, listSubmissions, listCourses, listLessons, listCategories,
  indexById, sortAssignments, sortByNewest, itemDate,
} from '../data.js';
import {
  pageHeader, icon, escapeHtml, firstName, formatRole, formatDate, dueBadge, scoreBadge,
  emptyState,
} from '../ui.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

function statCard({ iconName, label, value, hint = '', tone = '' }) {
  return `<article class="stat-card${tone ? ` stat-${tone}` : ''}">
    <span class="stat-icon">${icon(iconName, 22)}</span>
    <div class="stat-body">
      <p class="stat-label">${escapeHtml(label)}</p>
      <p class="stat-value">${escapeHtml(value)}</p>
      ${hint ? `<p class="stat-hint">${escapeHtml(hint)}</p>` : ''}
    </div>
  </article>`;
}

function miniCourse({ href, title, meta, side = '', iconName = 'book-open' }) {
  return `<a class="mini-item" href="${href}">
    <span class="mini-icon">${icon(iconName, 19)}</span>
    <span class="mini-body">
      <span class="mini-title">${escapeHtml(title)}</span>
      <span class="mini-meta">${escapeHtml(meta)}</span>
    </span>
    <span class="mini-side">${side || icon('chevron-right', 18)}</span>
  </a>`;
}

/* ---------- Student ---------- */

async function studentDashboard(user) {
  const [myCourses, assignments, submissions, categories] = await Promise.all([
    listMyCourses(), listAssignments(), listSubmissions(), listCategories(),
  ]);
  const courses = myCourses || [];
  const tasks = assignments || [];
  const subs = submissions || [];
  const categoryMap = indexById(categories);
  const taskMap = indexById(tasks);
  const submissionByAssignment = new Map(subs.map((s) => [Number(s.assignment_id), s]));
  const courseStats = new Map();

  tasks.forEach((task) => {
    const key = Number(task.course_id);
    if (!courseStats.has(key)) courseStats.set(key, { total: 0, submitted: 0 });
    const entry = courseStats.get(key);
    entry.total += 1;
    if (submissionByAssignment.has(Number(task.id))) entry.submitted += 1;
  });

  const graded = subs.filter((s) => s.score !== null && s.score !== undefined);
  const pendingTasks = sortAssignments(tasks.filter((task) => !submissionByAssignment.has(Number(task.id))));
  const courseMap = indexById(courses);
  const recentSubs = sortByNewest(subs).slice(0, 5);

  const stats = `<div class="stats-grid">
    ${statCard({ iconName: 'book-open', label: 'Kursus diikuti', value: courses.length, hint: 'Kelas aktif di ruang belajarmu' })}
    ${statCard({ iconName: 'clipboard', label: 'Tugas tersedia', value: tasks.length, hint: `${graded.length} sudah dinilai` })}
    ${statCard({ iconName: 'circle-check', label: 'Sudah dikumpulkan', value: subs.length, hint: `${Math.max(tasks.length - pendingTasks.length, 0)} tugas terkumpul` })}
    ${statCard({ iconName: 'award', label: 'Nilai masuk', value: graded.length, hint: graded.length ? `Terakhir: ${graded[graded.length - 1].score}/100` : 'Belum ada nilai' })}
  </div>`;

  const coursePanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Lanjut belajar</h2>
        <p class="panel-sub">Kursus yang sedang kamu ikuti.</p>
      </div>
      <a class="panel-link" href="#/my-courses">Lihat semua ${icon('arrow-right', 15)}</a>
    </div>
    ${courses.length ? `<div class="mini-list">
      ${courses.slice(0, 4).map((course) => {
        const stat = courseStats.get(Number(course.id)) || { total: 0, submitted: 0 };
        const category = categoryMap.get(Number(course.category_id))?.name || 'Kursus';
        const meta = stat.total ? `${category} · ${stat.submitted}/${stat.total} tugas terkumpul` : `${category} · Belum ada tugas`;
        return miniCourse({ href: `#/courses/${course.id}`, title: course.title, meta });
      }).join('')}
    </div>` : emptyState({
      iconName: 'book-open',
      title: 'Belum ada kursus yang diikuti',
      text: 'Jelajahi katalog dan daftar ke kursus pertamamu.',
      action: '<a class="btn btn-primary btn-sm" href="#/courses">Jelajahi katalog</a>',
    })}
  </section>`;

  const pendingPanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Tugas mendatang</h2>
        <p class="panel-sub">Tugas yang belum kamu kumpulkan.</p>
      </div>
      <a class="panel-link" href="#/submissions">Tugas saya ${icon('arrow-right', 15)}</a>
    </div>
    ${pendingTasks.length ? `<div class="mini-list">
      ${pendingTasks.slice(0, 4).map((task) => {
        const course = courseMap.get(Number(task.course_id));
        const meta = course?.title || 'Kursus';
        return `<a class="mini-item mini-item-task" href="#/courses/${task.course_id}">
          <span class="mini-icon mini-icon-warm">${icon('file-text', 19)}</span>
          <span class="mini-body">
            <span class="mini-title">${escapeHtml(task.title)}</span>
            <span class="mini-meta">${escapeHtml(meta)}</span>
            <span class="mini-badge">${dueBadge(task.due_date)}</span>
          </span>
          <span class="mini-side">${icon('chevron-right', 18)}</span>
        </a>`;
      }).join('')}
    </div>` : emptyState({
      iconName: tasks.length ? 'circle-check' : 'clipboard',
      title: tasks.length ? 'Semua tugas sudah dikumpulkan' : 'Belum ada tugas',
      text: tasks.length ? 'Tidak ada yang menunggu. Kamu bisa mengulas materi atau bertanya ke asisten AI.' : 'Tugas dari kursus yang kamu ikuti akan muncul di sini.',
      action: tasks.length ? '<a class="btn btn-outline btn-sm" href="#/chat">Tanya asisten AI</a>' : '',
    })}
  </section>`;

  const gradesPanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Aktivitas pengumpulan</h2>
        <p class="panel-sub">Pantau status jawaban dan nilai terbaru.</p>
      </div>
      <a class="panel-link" href="#/submissions">Lihat semua ${icon('arrow-right', 15)}</a>
    </div>
    ${recentSubs.length ? `<div class="activity-list">
      ${recentSubs.map((sub) => {
        const task = taskMap.get(Number(sub.assignment_id));
        return `<div class="activity-row">
          <span class="activity-icon">${icon('file-text', 18)}</span>
          <div class="activity-main">
            <p class="activity-title">${escapeHtml(task?.title || `Tugas #${sub.assignment_id}`)}</p>
            <p class="activity-meta">Dikumpulkan ${escapeHtml(formatDate(itemDate(sub)))}</p>
          </div>
          <div class="activity-side">${scoreBadge(sub.score)}</div>
        </div>`;
      }).join('')}
    </div>` : emptyState({
      iconName: 'file-text',
      title: 'Belum ada pengumpulan',
      text: 'Setelah kamu mengirim jawaban tugas, statusnya akan tampil di sini.',
    })}
  </section>`;

  return {
    header: pageHeader({
      eyebrow: `Dashboard ${formatRole(user.role)}`,
      title: `${greeting()}, ${firstName(user.name)}`,
      description: 'Ini ringkasan ruang belajarmu hari ini. Lanjutkan langkah kecil yang sudah dimulai.',
      actions: `<a class="btn btn-primary" href="#/courses">${icon('book-open', 18)} Jelajahi katalog</a>
        <a class="btn btn-outline" href="#/chat">${icon('sparkles', 18)} Tanya asisten</a>`,
    }),
    body: `${stats}<div class="dash-grid">${coursePanel}${pendingPanel}</div>${gradesPanel}`,
  };
}

/* ---------- Instructor ---------- */

async function instructorDashboard(user) {
  const [allCourses, allLessons, allAssignments, allSubmissions, categories] = await Promise.all([
    listCourses(), listLessons(), listAssignments(), listSubmissions(), listCategories(),
  ]);
  const courses = (allCourses || []).filter((c) => Number(c.instructor_id) === Number(user.id));
  const courseIds = new Set(courses.map((c) => Number(c.id)));
  const courseMap = indexById(courses);
  const categoryMap = indexById(categories);
  const lessons = (allLessons || []).filter((l) => courseIds.has(Number(l.course_id)));
  const assignments = (allAssignments || []).filter((a) => courseIds.has(Number(a.course_id)));
  const assignmentMap = indexById(assignments);
  const assignmentIds = new Set(assignments.map((a) => Number(a.id)));
  const submissions = (allSubmissions || []).filter((s) => assignmentIds.has(Number(s.assignment_id)));
  const ungraded = sortByNewest(submissions.filter((s) => s.score === null || s.score === undefined));

  const stats = `<div class="stats-grid">
    ${statCard({ iconName: 'folder', label: 'Kursus Anda', value: courses.length, hint: 'Kelas yang Anda ajar' })}
    ${statCard({ iconName: 'book', label: 'Materi', value: lessons.length, hint: 'Tersebar di semua kursus' })}
    ${statCard({ iconName: 'clipboard', label: 'Tugas', value: assignments.length, hint: `${submissions.length} pengumpulan masuk` })}
    ${statCard({ iconName: 'award', label: 'Perlu dinilai', value: ungraded.length, hint: ungraded.length ? 'Menunggu umpan balik' : 'Semua sudah dinilai' })}
  </div>`;

  const coursePanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Kursus yang Anda ajar</h2>
        <p class="panel-sub">Kelola materi, tugas, dan penilaian dari sini.</p>
      </div>
      <a class="panel-link" href="#/manage/courses">Kelola kursus ${icon('arrow-right', 15)}</a>
    </div>
    ${courses.length ? `<div class="mini-list">
      ${courses.slice(0, 5).map((course) => {
        const category = categoryMap.get(Number(course.category_id))?.name || 'Kursus';
        const lessonCount = lessons.filter((l) => Number(l.course_id) === Number(course.id)).length;
        const taskCount = assignments.filter((a) => Number(a.course_id) === Number(course.id)).length;
        return miniCourse({
          href: `#/courses/${course.id}`,
          title: course.title,
          meta: `${category} · ${lessonCount} materi · ${taskCount} tugas`,
          iconName: 'folder',
        });
      }).join('')}
    </div>` : emptyState({
      iconName: 'folder',
      title: 'Belum ada kursus',
      text: 'Buat kursus pertama Anda, lalu tambahkan materi dan tugas.',
      action: '<a class="btn btn-primary btn-sm" href="#/manage/courses?new=1">Buat kursus baru</a>',
    })}
  </section>`;

  const gradingPanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Menunggu penilaian</h2>
        <p class="panel-sub">Pengumpulan terbaru yang belum diberi nilai.</p>
      </div>
      <a class="panel-link" href="#/submissions">Buka penilaian ${icon('arrow-right', 15)}</a>
    </div>
    ${ungraded.length ? `<div class="activity-list">
      ${ungraded.slice(0, 5).map((sub) => {
        const task = assignmentMap.get(Number(sub.assignment_id));
        const course = task ? courseMap.get(Number(task.course_id)) : null;
        return `<div class="activity-row">
          <span class="activity-icon">${icon('file-text', 18)}</span>
          <div class="activity-main">
            <p class="activity-title">${escapeHtml(task?.title || `Tugas #${sub.assignment_id}`)}</p>
            <p class="activity-meta">Siswa #${escapeHtml(sub.student_id)}${course ? ` · ${escapeHtml(course.title)}` : ''}</p>
          </div>
          <div class="activity-side">
            <a class="btn btn-outline btn-sm" href="#/submissions?assignment=${sub.assignment_id}">Nilai</a>
          </div>
        </div>`;
      }).join('')}
    </div>` : emptyState({
      iconName: submissions.length ? 'circle-check' : 'clipboard',
      title: submissions.length ? 'Semua pengumpulan sudah dinilai' : 'Belum ada pengumpulan',
      text: submissions.length ? 'Tidak ada yang menunggu penilaian saat ini.' : 'Setelah siswa mengumpulkan tugas, datanya akan muncul di sini.',
    })}
  </section>`;

  return {
    header: pageHeader({
      eyebrow: `Dashboard ${formatRole(user.role)}`,
      title: `${greeting()}, ${firstName(user.name)}`,
      description: 'Pantau kelas yang Anda ajar dan berikan umpan balik untuk siswa.',
      actions: `<a class="btn btn-primary" href="#/manage/courses?new=1">${icon('plus', 18)} Kursus baru</a>
        <a class="btn btn-outline" href="#/submissions">${icon('clipboard', 18)} Penilaian</a>`,
    }),
    body: `${stats}<div class="dash-grid">${coursePanel}${gradingPanel}</div>`,
  };
}

/* ---------- Admin ---------- */

async function adminDashboard(user) {
  const [categories, courses, lessons, assignments, submissions] = await Promise.all([
    listCategories(), listCourses(), listLessons(), listAssignments(), listSubmissions(),
  ]);
  const cats = categories || [];
  const courseList = courses || [];
  const assignmentMap = indexById(assignments);
  const courseMap = indexById(courseList);
  const ungraded = (submissions || []).filter((s) => s.score === null || s.score === undefined);

  const stats = `<div class="stats-grid stats-grid-5">
    ${statCard({ iconName: 'tags', label: 'Kategori', value: cats.length, hint: 'Pengelompokan kursus' })}
    ${statCard({ iconName: 'folder', label: 'Kursus', value: courseList.length, hint: 'Total di platform' })}
    ${statCard({ iconName: 'book', label: 'Materi', value: (lessons || []).length, hint: 'Seluruh materi' })}
    ${statCard({ iconName: 'clipboard', label: 'Tugas', value: (assignments || []).length, hint: 'Seluruh tugas' })}
    ${statCard({ iconName: 'award', label: 'Pengumpulan', value: (submissions || []).length, hint: `${ungraded.length} belum dinilai` })}
  </div>`;

  const quickPanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Akses cepat</h2>
        <p class="panel-sub">Kelola konten utama platform.</p>
      </div>
    </div>
    <div class="quick-grid">
      <a class="quick-card" href="#/categories">
        <span class="quick-icon">${icon('tags', 21)}</span>
        <span class="quick-body">
          <span class="quick-title">Kategori</span>
          <span class="quick-text">${cats.length} kategori terdaftar</span>
        </span>
        ${icon('arrow-right', 17)}
      </a>
      <a class="quick-card" href="#/manage/courses">
        <span class="quick-icon">${icon('folder', 21)}</span>
        <span class="quick-body">
          <span class="quick-title">Kelola kursus</span>
          <span class="quick-text">${courseList.length} kursus tersedia</span>
        </span>
        ${icon('arrow-right', 17)}
      </a>
      <a class="quick-card" href="#/submissions">
        <span class="quick-icon">${icon('clipboard', 21)}</span>
        <span class="quick-body">
          <span class="quick-title">Penilaian</span>
          <span class="quick-text">${ungraded.length} pengumpulan perlu dinilai</span>
        </span>
        ${icon('arrow-right', 17)}
      </a>
    </div>
  </section>`;

  const recent = sortByNewest(submissions || []).slice(0, 6);
  const recentPanel = `<section class="panel">
    <div class="panel-head">
      <div>
        <h2 class="panel-title">Pengumpulan terbaru</h2>
        <p class="panel-sub">Aktivitas terakhir dari seluruh kursus.</p>
      </div>
      <a class="panel-link" href="#/submissions">Semua penilaian ${icon('arrow-right', 15)}</a>
    </div>
    ${recent.length ? `<div class="activity-list">
      ${recent.map((sub) => {
        const task = assignmentMap.get(Number(sub.assignment_id));
        const course = task ? courseMap.get(Number(task.course_id)) : null;
        return `<div class="activity-row">
          <span class="activity-icon">${icon('file-text', 18)}</span>
          <div class="activity-main">
            <p class="activity-title">${escapeHtml(task?.title || `Tugas #${sub.assignment_id}`)}</p>
            <p class="activity-meta">Siswa #${escapeHtml(sub.student_id)}${course ? ` · ${escapeHtml(course.title)}` : ''} · ${escapeHtml(formatDate(itemDate(sub)))}</p>
          </div>
          <div class="activity-side">${scoreBadge(sub.score)}</div>
        </div>`;
      }).join('')}
    </div>` : emptyState({
      iconName: 'clipboard',
      title: 'Belum ada pengumpulan',
      text: 'Pengumpulan tugas dari siswa akan tampil di sini.',
    })}
  </section>`;

  return {
    header: pageHeader({
      eyebrow: `Dashboard ${formatRole(user.role)}`,
      title: `${greeting()}, ${firstName(user.name)}`,
      description: 'Pantau konten platform dan pastikan semua kebutuhan belajar tersedia.',
      actions: `<a class="btn btn-primary" href="#/manage/courses?new=1">${icon('plus', 18)} Kursus baru</a>
        <a class="btn btn-outline" href="#/categories">${icon('tags', 18)} Kelola kategori</a>`,
    }),
    body: `${stats}${quickPanel}${recentPanel}`,
  };
}

export async function dashboardPage(ctx) {
  const { user } = ctx;
  let view;
  if (user.role === 'instructor') view = await instructorDashboard(user);
  else if (user.role === 'admin') view = await adminDashboard(user);
  else view = await studentDashboard(user);
  return { html: `<div class="page-stack">${view.header}${view.body}</div>` };
}
