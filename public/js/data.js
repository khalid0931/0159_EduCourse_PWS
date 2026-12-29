import { api } from './api.js';

export const listCategories = () => api('/categories');
export const listCourses = () => api('/courses');
export const getCourse = (id) => api(`/courses/${id}`);
export const listMyCourses = () => api('/me/courses');
export const listLessons = () => api('/lessons');
export const listAssignments = () => api('/assignments');
export const listSubmissions = () => api('/submissions');

export function indexById(items) {
  return new Map((items || []).map((item) => [Number(item.id), item]));
}

export function sortLessons(lessons) {
  return [...(lessons || [])].sort((a, b) => {
    const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || Number(a.id) - Number(b.id);
  });
}

export function sortAssignments(assignments) {
  return [...(assignments || [])].sort((a, b) => {
    const da = a.due_date ? new Date(a.due_date).getTime() : Number.MAX_SAFE_INTEGER;
    const db = b.due_date ? new Date(b.due_date).getTime() : Number.MAX_SAFE_INTEGER;
    const va = Number.isNaN(da) ? Number.MAX_SAFE_INTEGER : da;
    const vb = Number.isNaN(db) ? Number.MAX_SAFE_INTEGER : db;
    return va - vb || Number(a.id) - Number(b.id);
  });
}

export function sortByNewest(items, dateKeys = ['updatedAt', 'createdAt', 'updated_at', 'created_at']) {
  const stamp = (item) => {
    for (const key of dateKeys) {
      if (item?.[key]) {
        const time = new Date(item[key]).getTime();
        if (!Number.isNaN(time)) return time;
      }
    }
    return Number(item?.id) || 0;
  };
  return [...(items || [])].sort((a, b) => stamp(b) - stamp(a));
}

export function itemDate(item, keys = ['updatedAt', 'createdAt', 'updated_at', 'created_at']) {
  for (const key of keys) {
    if (item?.[key]) return item[key];
  }
  return null;
}
