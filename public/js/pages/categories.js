import { api } from '../api.js';
import { listCategories, listCourses } from '../data.js';
import {
  pageHeader, icon, escapeHtml, emptyState, badge, busy, toast, openModal, confirmDialog,
  showAlert, clearAlert, clearFieldErrors, fieldError,
} from '../ui.js';

export async function categoriesPage(ctx) {
  const [allCategories, allCourses] = await Promise.all([listCategories(), listCourses()]);
  const categories = allCategories || [];
  const courses = allCourses || [];

  const header = pageHeader({
    eyebrow: 'Manajemen Konten',
    title: 'Kategori kursus',
    description: 'Kelompokkan kursus agar siswa lebih mudah menemukan kelas yang sesuai.',
    actions: `<button type="button" class="btn btn-primary" data-action="new-category">${icon('plus', 18)} Kategori baru</button>`,
  });

  if (!categories.length) {
    return {
      html: `<div class="page-stack">${header}${emptyState({
        iconName: 'tags',
        title: 'Belum ada kategori',
        text: 'Buat kategori pertama sebelum menambahkan kursus ke platform.',
        action: `<button type="button" class="btn btn-primary" data-action="new-category">${icon('plus', 18)} Buat kategori pertama</button>`,
      })}</div>`,
    };
  }

  function courseCount(categoryId) {
    return courses.filter((course) => Number(course.category_id) === Number(categoryId)).length;
  }

  const body = `<div class="toolbar">
      <div class="search-box">
        ${icon('search', 18)}
        <label class="sr-only" for="category-search">Cari kategori</label>
        <input id="category-search" type="search" placeholder="Cari nama atau deskripsi kategori..." autocomplete="off">
      </div>
      <p class="toolbar-count" id="category-count" aria-live="polite"></p>
    </div>
    <div id="category-grid" class="category-grid"></div>`;

  function mount(pageEl) {
    const grid = pageEl.querySelector('#category-grid');
    const searchInput = pageEl.querySelector('#category-search');
    const count = pageEl.querySelector('#category-count');

    function categoryCard(category) {
      const used = courseCount(category.id);
      return `<article class="category-card" data-category-id="${category.id}">
        <div class="category-head">
          <span class="category-icon">${icon('tags', 22)}</span>
          ${badge(`${used} kursus`, used ? 'accent' : 'neutral', 'folder')}
        </div>
        <h3>${escapeHtml(category.name)}</h3>
        <p class="category-desc">${escapeHtml(category.description || 'Belum ada deskripsi untuk kategori ini.')}</p>
        <div class="category-foot">
          <span class="category-usage">${used ? `Dipakai oleh ${used} kursus` : 'Belum dipakai kursus'}</span>
          <div class="category-actions">
            <button type="button" class="icon-btn" data-action="edit-category" data-id="${category.id}" aria-label="Edit kategori ${escapeHtml(category.name)}" title="Edit kategori">${icon('edit', 17)}</button>
            <button type="button" class="icon-btn icon-btn-danger" data-action="delete-category" data-id="${category.id}" aria-label="Hapus kategori ${escapeHtml(category.name)}" title="${used ? 'Kategori yang masih dipakai tidak dapat dihapus' : 'Hapus kategori'}">${icon('trash', 17)}</button>
          </div>
        </div>
      </article>`;
    }

    function applyFilter() {
      const q = searchInput.value.trim().toLowerCase();
      const filtered = categories.filter((cat) => !q || `${cat.name || ''} ${cat.description || ''}`.toLowerCase().includes(q));
      count.textContent = `${filtered.length} dari ${categories.length} kategori`;
      grid.innerHTML = filtered.length
        ? filtered.map(categoryCard).join('')
        : emptyState({
          iconName: 'search',
          title: 'Kategori tidak ditemukan',
          text: 'Coba kata kunci lain untuk mencari kategori.',
          action: '<button type="button" class="btn btn-outline btn-sm" data-clear-search>Hapus pencarian</button>',
        });
    }

    function openCategoryForm(category = null) {
      const editing = Boolean(category);
      const content = `<form id="category-form" class="form-stack" novalidate>
        <div class="form-alert" role="alert" hidden></div>
        <div class="field">
          <label for="category-name">Nama kategori</label>
          <input id="category-name" name="name" type="text" value="${escapeHtml(category?.name || '')}" placeholder="Contoh: Pengembangan Web" maxlength="140" required data-autofocus>
          <p class="field-error" data-error-for="name" hidden></p>
        </div>
        <div class="field">
          <label for="category-description">Deskripsi <span class="label-optional">(opsional)</span></label>
          <textarea id="category-description" name="description" rows="4" placeholder="Jelaskan jenis kursus yang masuk kategori ini...">${escapeHtml(category?.description || '')}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-close>Batal</button>
          <button type="submit" class="btn btn-primary">${editing ? 'Simpan perubahan' : 'Buat kategori'}</button>
        </div>
      </form>`;

      const modal = openModal({
        title: editing ? 'Edit kategori' : 'Kategori baru',
        subtitle: editing ? 'Perbarui nama atau deskripsi kategori.' : 'Tambahkan kelompok baru untuk kursus.',
        content,
        size: 'md',
      });
      const form = modal.body.querySelector('#category-form');
      const alertBox = form.querySelector('.form-alert');
      const submit = form.querySelector('button[type="submit"]');
      modal.body.querySelector('[data-close]')?.addEventListener('click', modal.close);

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearAlert(alertBox);
        clearFieldErrors(form);
        const name = form.elements.name.value.trim();
        const description = form.elements.description.value.trim();
        if (!name) {
          fieldError(form, 'name', 'Nama kategori wajib diisi.');
          form.elements.name.focus();
          return;
        }
        busy(submit, true, editing ? 'Menyimpan...' : 'Membuat...');
        try {
          if (editing) await api(`/categories/${category.id}`, { method: 'PUT', body: { name, description } });
          else await api('/categories', { method: 'POST', body: { name, description } });
          if (!ctx.isCurrent()) return;
          toast(editing ? 'Kategori berhasil diperbarui.' : 'Kategori baru berhasil dibuat.', 'success');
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

    async function deleteCategory(category) {
      const used = courseCount(category.id);
      if (used > 0) {
        toast(`Kategori "${category.name}" masih dipakai oleh ${used} kursus. Pindahkan atau hapus kursus tersebut terlebih dahulu.`, 'info', 5200);
        return;
      }
      const ok = await confirmDialog({
        title: 'Hapus kategori ini?',
        message: `Kategori "${category.name}" akan dihapus permanen.`,
        confirmLabel: 'Hapus kategori',
      });
      if (!ok || !ctx.isCurrent()) return;
      try {
        await api(`/categories/${category.id}`, { method: 'DELETE' });
        if (!ctx.isCurrent()) return;
        toast('Kategori berhasil dihapus.', 'success');
        ctx.reload({ preserveScroll: true });
      } catch (err) {
        if (ctx.isCurrent()) toast(err.message, 'error');
      }
    }

    ctx.on(searchInput, 'input', applyFilter);
    ctx.on(grid, 'click', (event) => {
      if (event.target.closest('[data-clear-search]')) {
        searchInput.value = '';
        applyFilter();
        searchInput.focus();
      }
    });
    ctx.on(pageEl, 'click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      if (button.dataset.action === 'new-category') {
        openCategoryForm(null);
      } else if (button.dataset.action === 'edit-category') {
        const category = categories.find((cat) => Number(cat.id) === Number(button.dataset.id));
        if (category) openCategoryForm(category);
      } else if (button.dataset.action === 'delete-category') {
        const category = categories.find((cat) => Number(cat.id) === Number(button.dataset.id));
        if (category) deleteCategory(category);
      }
    });

    applyFilter();
  }

  return { html: `<div class="page-stack">${header}${body}</div>`, mount };
}
