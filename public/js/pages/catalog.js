import { api } from '../api.js';
import {
  getCourse, listCategories, listCourses, listMyCourses, indexById,
} from '../data.js';
import {
  pageHeader, icon, escapeHtml, emptyState, badge, busy, toast,
} from '../ui.js';
import { learningCourseView } from './learning.js';
import { manageCourseView } from './courseManage.js';

function courseCoverClass(id) {
  const tones = ['cover-1', 'cover-2', 'cover-3', 'cover-4'];
  return tones[(Number(id) || 0) % tones.length];
}

function courseCard(course, { categoryName, statusHtml = '', extraHtml = '' }) {
  return `<a class="course-card" href="#/courses/${course.id}">
    <div class="course-cover ${courseCoverClass(course.id)}">
      <span class="course-cover-cat">${icon('tags', 14)} ${escapeHtml(categoryName)}</span>
      <span class="course-cover-icon">${icon('book-open', 28)}</span>
    </div>
    <div class="course-card-body">
      <h3>${escapeHtml(course.title)}</h3>
      <p class="course-desc">${escapeHtml(course.description || 'Belum ada deskripsi untuk kursus ini.')}</p>
      ${extraHtml}
      <div class="course-card-foot">
        <span class="course-cat">${icon('folder', 14)} ${escapeHtml(categoryName)}</span>
        ${statusHtml}
      </div>
    </div>
  </a>`;
}

export async function catalogPage(ctx) {
  const { user } = ctx;
  const [courses, categories, myCourses] = await Promise.all([
    listCourses(),
    listCategories(),
    user.role === 'student' ? listMyCourses() : Promise.resolve([]),
  ]);
  const courseList = courses || [];
  const categoryMap = indexById(categories);
  const myCourseIds = new Set((myCourses || []).map((c) => Number(c.id)));

  const header = pageHeader({
    eyebrow: 'Katalog Kursus',
    title: 'Temukan kelas berikutnya',
    description: user.role === 'student'
      ? 'Pilih kursus yang sesuai dengan tujuan belajarmu, lalu daftar untuk membuka materi dan tugas.'
      : 'Lihat semua kursus yang tersedia di platform EduCourse.',
    actions: user.role !== 'student'
      ? `<a class="btn btn-primary" href="#/manage/courses?new=1">${icon('plus', 18)} Kursus baru</a>`
      : '',
  });

  const body = courseList.length
    ? `<div class="toolbar">
        <div class="search-box">
          ${icon('search', 18)}
          <label class="sr-only" for="catalog-search">Cari kursus</label>
          <input id="catalog-search" type="search" placeholder="Cari judul atau deskripsi kursus..." autocomplete="off">
        </div>
        <div class="select-box">
          <label class="sr-only" for="catalog-category">Filter kategori</label>
          <select id="catalog-category">
            <option value="">Semua kategori</option>
            ${(categories || []).map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="catalog-reset" hidden>${icon('refresh', 16)} Reset</button>
        <p class="toolbar-count" id="catalog-count" aria-live="polite"></p>
      </div>
      <div id="catalog-grid" class="course-grid"></div>`
    : emptyState({
      iconName: 'book-open',
      title: 'Belum ada kursus yang tersedia',
      text: user.role === 'student'
        ? 'Instruktur belum menerbitkan kursus. Kembali lagi nanti, ya.'
        : 'Mulai dengan membuat kursus pertama dan lengkapi materinya.',
      action: user.role !== 'student'
        ? `<a class="btn btn-primary" href="#/manage/courses?new=1">${icon('plus', 18)} Buat kursus pertama</a>`
        : '<a class="btn btn-outline" href="#/dashboard">Kembali ke dashboard</a>',
    });

  function mount(pageEl) {
    const grid = pageEl.querySelector('#catalog-grid');
    if (!grid) return;
    const searchInput = pageEl.querySelector('#catalog-search');
    const categorySelect = pageEl.querySelector('#catalog-category');
    const resetButton = pageEl.querySelector('#catalog-reset');
    const count = pageEl.querySelector('#catalog-count');

    function courseStatus(course) {
      if (user.role === 'student') {
        return myCourseIds.has(Number(course.id))
          ? badge('Terdaftar', 'success', 'check')
          : `<span class="course-link">Lihat kursus ${icon('arrow-right', 16)}</span>`;
      }
      const owner = Number(course.instructor_id) === Number(user.id);
      return badge(owner ? 'Kursus Anda' : 'Lihat detail', owner ? 'accent' : 'neutral', owner ? 'folder' : '');
    }

    function applyFilter() {
      const q = searchInput.value.trim().toLowerCase();
      const category = categorySelect.value;
      const filtered = courseList.filter((course) => {
        const matchQuery = !q || `${course.title || ''} ${course.description || ''}`.toLowerCase().includes(q);
        const matchCategory = !category || String(course.category_id) === category;
        return matchQuery && matchCategory;
      });
      count.textContent = `${filtered.length} dari ${courseList.length} kursus`;
      resetButton.hidden = !q && !category;
      if (!filtered.length) {
        grid.innerHTML = emptyState({
          iconName: 'search',
          title: 'Kursus tidak ditemukan',
          text: 'Coba kata kunci lain atau tampilkan semua kategori.',
          action: '<button type="button" class="btn btn-outline btn-sm" data-reset-filter>Reset filter</button>',
        });
        return;
      }
      grid.innerHTML = filtered.map((course) => courseCard(course, {
        categoryName: categoryMap.get(Number(course.category_id))?.name || 'Tanpa kategori',
        statusHtml: courseStatus(course),
      })).join('');
    }

    const resetFilter = () => {
      searchInput.value = '';
      categorySelect.value = '';
      applyFilter();
    };

    ctx.on(searchInput, 'input', applyFilter);
    ctx.on(categorySelect, 'change', applyFilter);
    ctx.on(resetButton, 'click', () => { resetFilter(); searchInput.focus(); });
    ctx.on(grid, 'click', (event) => {
      if (event.target.closest('[data-reset-filter]')) resetFilter();
    });
    applyFilter();
  }

  return { html: `<div class="page-stack">${header}${body}</div>`, mount };
}

function previewCourseHtml({ course, categoryName, isStudent, isOwner, isAdmin }) {
  const description = course.description || 'Belum ada deskripsi untuk kursus ini.';
  let actionPanel = '';
  if (isStudent) {
    actionPanel = `<div class="preview-panel">
      <div class="preview-icon">${icon('lock', 28)}</div>
      <h2>Mulai kursus ini</h2>
      <p>Daftar ke kursus untuk membuka seluruh materi, melihat tugas, dan mengumpulkan jawaban.</p>
      <button type="button" class="btn btn-primary btn-lg" id="enroll-btn">${icon('graduation-cap', 19)} Daftar ke kursus ini</button>
      <p class="preview-note">${icon('info', 15)} Pendaftaran gratis dan langsung aktif.</p>
    </div>`;
  } else {
    actionPanel = `<div class="preview-panel">
      <div class="preview-icon">${icon('lock', 28)}</div>
      <h2>Kursus ini dikelola instruktur lain</h2>
      <p>Anda hanya dapat melihat informasi umum kursus ini. Materi dan tugas hanya dapat dikelola oleh pemilik kursus atau admin.</p>
    </div>`;
  }

  return `<div class="page-stack">
    <a class="back-link" href="#/courses">${icon('arrow-left', 16)} Kembali ke katalog</a>
    <article class="course-hero">
      <div class="course-hero-main">
        <div class="hero-badges">
          ${badge(categoryName, 'accent', 'tags')}
          ${isStudent ? badge('Belum terdaftar', 'neutral', 'lock') : badge('Hanya lihat', 'neutral', 'lock')}
        </div>
        <h1>${escapeHtml(course.title)}</h1>
        <p class="course-hero-desc">${escapeHtml(description)}</p>
        <div class="course-hero-meta">
          <span>${icon('user-plus', 17)} ${isOwner ? 'Kursus Anda' : `Instruktur #${course.instructor_id}`}</span>
          ${isAdmin ? `<span>${icon('shield', 17)} Akses admin</span>` : ''}
        </div>
      </div>
    </article>
    <div class="preview-layout">
      ${actionPanel}
      <div class="preview-info">
        <h3>Apa yang akan kamu dapatkan?</h3>
        <ul class="check-list">
          <li>${icon('circle-check', 18)} Materi pembelajaran yang tersusun sesuai urutan.</li>
          <li>${icon('circle-check', 18)} Tugas dengan instruksi dan tenggat yang jelas.</li>
          <li>${icon('circle-check', 18)} Nilai dan umpan balik langsung dari instruktur.</li>
        </ul>
      </div>
    </div>
  </div>`;
}

export async function courseDetailPage(ctx) {
  const id = Number(ctx.params.id);
  const { user } = ctx;
  const [course, categories] = await Promise.all([getCourse(ctx.params.id), listCategories()]);
  if (!ctx.isCurrent()) return {};
  ctx.setTitle(course.title);
  const categoryMap = indexById(categories);
  const categoryName = categoryMap.get(Number(course.category_id))?.name || 'Tanpa kategori';

  const canManage = user.role === 'admin'
    || (user.role === 'instructor' && Number(course.instructor_id) === Number(user.id));

  if (canManage) {
    return manageCourseView(ctx, { course, categories });
  }

  if (user.role === 'student') {
    const myCourses = await listMyCourses();
    if (!ctx.isCurrent()) return {};
    const enrolled = (myCourses || []).some((c) => Number(c.id) === Number(course.id));
    if (enrolled) {
      return learningCourseView(ctx, { course, categories });
    }
  }

  const html = previewCourseHtml({
    course,
    categoryName,
    isStudent: user.role === 'student',
    isOwner: canManage,
    isAdmin: user.role === 'admin',
  });

  function mount(pageEl) {
    const enrollButton = pageEl.querySelector('#enroll-btn');
    if (!enrollButton) return;
    ctx.on(enrollButton, 'click', async () => {
      busy(enrollButton, true, 'Mendaftarkan...');
      try {
        await api(`/courses/${id}/enroll`, { method: 'POST' });
        if (!ctx.isCurrent()) return;
        toast(`Berhasil mendaftar ke "${course.title}".`, 'success');
        ctx.reload({ preserveScroll: false });
      } catch (err) {
        if (!ctx.isCurrent()) return;
        if (err.status === 409) {
          toast('Anda sudah terdaftar di kursus ini.', 'info');
          ctx.reload({ preserveScroll: false });
          return;
        }
        toast(err.message, 'error');
        busy(enrollButton, false);
      }
    });
  }

  return { html, mount };
}
