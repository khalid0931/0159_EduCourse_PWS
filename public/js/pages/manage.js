import { api } from '../api.js';
import {
  listCourses, listCategories, listLessons, listAssignments, indexById,
} from '../data.js';
import {
  pageHeader, icon, escapeHtml, emptyState, badge, toast, confirmDialog,
} from '../ui.js';
import { openCourseForm } from '../courseForm.js';

function coverClass(id) {
  const tones = ['cover-1', 'cover-2', 'cover-3', 'cover-4'];
  return tones[(Number(id) || 0) % tones.length];
}

export async function manageCoursesPage(ctx) {
  const { user, role } = ctx;
  const [allCourses, categories, allLessons, allAssignments] = await Promise.all([
    listCourses(), listCategories(), listLessons(), listAssignments(),
  ]);
  const categoryMap = indexById(categories);
  const myCourses = role === 'admin'
    ? (allCourses || [])
    : (allCourses || []).filter((course) => Number(course.instructor_id) === Number(user.id));
  const courseIds = new Set(myCourses.map((course) => Number(course.id)));
  const lessons = (allLessons || []).filter((lesson) => courseIds.has(Number(lesson.course_id)));
  const assignments = (allAssignments || []).filter((task) => courseIds.has(Number(task.course_id)));
  const hasCategories = (categories || []).length > 0;

  const header = pageHeader({
    eyebrow: 'Manajemen Kelas',
    title: role === 'admin' ? 'Kelola kursus' : 'Kursus saya',
    description: role === 'admin'
      ? 'Buat dan kelola seluruh kursus di platform, termasuk materi dan tugasnya.'
      : 'Buat kursus, susun materi, dan siapkan tugas untuk siswa Anda.',
    actions: `<button type="button" class="btn btn-primary" data-action="new-course">${icon('plus', 18)} Kursus baru</button>`,
  });

  const categoryNotice = !hasCategories
    ? `<div class="form-notice">
        <strong>Belum ada kategori.</strong>
        <span>${role === 'admin'
          ? 'Buat kategori terlebih dahulu sebelum menambahkan kursus. <a href="#/categories">Buka halaman kategori</a>.'
          : 'Minta admin menambahkan kategori terlebih dahulu agar Anda bisa membuat kursus.'}</span>
      </div>`
    : '';

  if (!myCourses.length) {
    return {
      html: `<div class="page-stack">${header}${categoryNotice}${emptyState({
        iconName: 'folder',
        title: role === 'admin' ? 'Belum ada kursus di platform' : 'Belum ada kursus yang Anda buat',
        text: 'Mulai dengan membuat kursus pertama, lalu tambahkan materi dan tugas di dalamnya.',
        action: `<button type="button" class="btn btn-primary" data-action="new-course">${icon('plus', 18)} Buat kursus pertama</button>`,
      })}</div>`,
    };
  }

  const body = `<div class="toolbar">
      <div class="search-box">
        ${icon('search', 18)}
        <label class="sr-only" for="manage-course-search">Cari kursus</label>
        <input id="manage-course-search" type="search" placeholder="Cari kursus yang Anda kelola..." autocomplete="off">
      </div>
      <div class="select-box">
        <label class="sr-only" for="manage-course-category">Filter kategori</label>
        <select id="manage-course-category">
          <option value="">Semua kategori</option>
          ${(categories || []).map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" id="manage-course-reset" hidden>${icon('refresh', 16)} Reset</button>
      <p class="toolbar-count" id="manage-course-count" aria-live="polite"></p>
    </div>
    <div id="manage-course-list" class="manage-course-list"></div>`;

  function mount(pageEl) {
    const list = pageEl.querySelector('#manage-course-list');
    const searchInput = pageEl.querySelector('#manage-course-search');
    const categorySelect = pageEl.querySelector('#manage-course-category');
    const resetButton = pageEl.querySelector('#manage-course-reset');
    const count = pageEl.querySelector('#manage-course-count');

    function courseRow(course) {
      const categoryName = categoryMap.get(Number(course.category_id))?.name || 'Tanpa kategori';
      const lessonCount = lessons.filter((l) => Number(l.course_id) === Number(course.id)).length;
      const taskCount = assignments.filter((a) => Number(a.course_id) === Number(course.id)).length;
      const ownerText = Number(course.instructor_id) === Number(user.id) ? 'Milik Anda' : `Instruktur #${course.instructor_id}`;
      return `<article class="manage-course" data-course-id="${course.id}">
        <div class="manage-course-icon ${coverClass(course.id)}">${icon('book-open', 22)}</div>
        <div class="manage-course-body">
          <div class="manage-course-top">
            <h3><a href="#/courses/${course.id}">${escapeHtml(course.title)}</a></h3>
            <div class="task-badges">
              ${badge(categoryName, 'accent', 'tags')}
              ${badge(ownerText, 'neutral', 'folder')}
            </div>
          </div>
          <p class="manage-course-desc">${escapeHtml(course.description || 'Belum ada deskripsi untuk kursus ini.')}</p>
          <p class="manage-course-meta">
            <span>${icon('book', 15)} ${lessonCount} materi</span>
            <span>${icon('clipboard', 15)} ${taskCount} tugas</span>
          </p>
        </div>
        <div class="manage-course-actions">
          <a class="btn btn-outline btn-sm" href="#/courses/${course.id}">${icon('folder', 16)} Kelola</a>
          <button type="button" class="icon-btn" data-action="edit-course" data-id="${course.id}" aria-label="Edit kursus ${escapeHtml(course.title)}" title="Edit kursus">${icon('edit', 17)}</button>
          <button type="button" class="icon-btn icon-btn-danger" data-action="delete-course" data-id="${course.id}" aria-label="Hapus kursus ${escapeHtml(course.title)}" title="Hapus kursus">${icon('trash', 17)}</button>
        </div>
      </article>`;
    }

    function applyFilter() {
      const q = searchInput.value.trim().toLowerCase();
      const category = categorySelect.value;
      const filtered = myCourses.filter((course) => {
        const matchQuery = !q || `${course.title || ''} ${course.description || ''}`.toLowerCase().includes(q);
        const matchCategory = !category || String(course.category_id) === category;
        return matchQuery && matchCategory;
      });
      count.textContent = `${filtered.length} dari ${myCourses.length} kursus`;
      resetButton.hidden = !q && !category;
      if (!filtered.length) {
        list.innerHTML = emptyState({
          iconName: 'search',
          title: 'Kursus tidak ditemukan',
          text: 'Coba kata kunci lain atau tampilkan semua kategori.',
          action: '<button type="button" class="btn btn-outline btn-sm" data-reset-filter>Reset filter</button>',
        });
        return;
      }
      list.innerHTML = filtered.map(courseRow).join('');
    }

    function resetFilter() {
      searchInput.value = '';
      categorySelect.value = '';
      applyFilter();
    }

    function openNewCourse() {
      openCourseForm({
        course: null,
        categories: categories || [],
        isAdmin: role === 'admin',
        isCurrent: () => ctx.isCurrent(),
        onSaved: (created) => {
          if (created?.id) ctx.navigate(`#/courses/${created.id}`);
          else ctx.reload({ preserveScroll: true });
        },
      });
    }

    async function editCourse(course) {
      openCourseForm({
        course,
        categories: categories || [],
        isAdmin: role === 'admin',
        isCurrent: () => ctx.isCurrent(),
        onSaved: () => ctx.reload({ preserveScroll: true }),
      });
    }

    async function deleteCourse(course) {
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
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (ctx.isCurrent()) toast(err.message, 'error');
      }
    }

    ctx.on(searchInput, 'input', applyFilter);
    ctx.on(categorySelect, 'change', applyFilter);
    ctx.on(resetButton, 'click', () => { resetFilter(); searchInput.focus(); });
    ctx.on(list, 'click', (event) => {
      if (event.target.closest('[data-reset-filter]')) resetFilter();
    });
    ctx.on(pageEl, 'click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'new-course') {
        openNewCourse();
      } else if (action === 'edit-course') {
        const course = myCourses.find((c) => Number(c.id) === Number(button.dataset.id));
        if (course) editCourse(course);
      } else if (action === 'delete-course') {
        const course = myCourses.find((c) => Number(c.id) === Number(button.dataset.id));
        if (course) deleteCourse(course);
      }
    });

    applyFilter();
    if (ctx.query.get('new') === '1') {
      try { history.replaceState(null, '', '#/manage/courses'); } catch { /* abaikan */ }
      openNewCourse();
    }
  }

  return { html: `<div class="page-stack">${header}${categoryNotice}${body}</div>`, mount };
}
