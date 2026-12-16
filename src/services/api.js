import { normalizeRole } from '../utils/permissions';

const TOKEN_KEY = 'rk_auth_token';
const USER_KEY = 'rk_current_user';

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return url || '';
  if (url.startsWith('/storage/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

export function getGoogleOAuthUrl() {
  return `${API_ORIGIN}/api/auth/google/redirect`;
}

function normalizeMediaUrls(value) {
  if (!API_ORIGIN || !value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(normalizeMediaUrls);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if ((k === 'cover_image' || k === 'avatar') && typeof v === 'string') {
      out[k] = resolveAssetUrl(v);
    } else if (v && typeof v === 'object') {
      out[k] = normalizeMediaUrls(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      ...parsed,
      avatar: resolveAssetUrl(parsed.avatar),
      role: normalizeRole(parsed.role),
    };
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({ ...user, role: normalizeRole(user.role) })
    );
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function clearAuthSession() {
  setAuthToken(null);
  setCurrentUser(null);
  window.dispatchEvent(new Event('rk-user-changed'));
}

async function request(path, options = {}) {
  const { method = 'GET', body = null, isFormData = false } = options;
  const headers = {
    Accept: 'application/json',
  };

  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let finalBody = body;
  if (body && !isFormData && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }

  const response = await fetch(`${API_ORIGIN}/api${path}`, {
    method,
    headers,
    body: finalBody,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || 'Terjadi kesalahan pada server.' };
  }

  if (!response.ok) {
    if (response.status === 401 && token && path !== '/login') {
      clearAuthSession();
    }

    let message = data?.message || 'Permintaan gagal diproses.';
    if (data?.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors).flat()[0];
      if (firstError) message = firstError;
    }

    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return normalizeMediaUrls(data);
}

// ======================================================
// Authentication & Profile
// ======================================================

export async function registerUser({ name, email, password, password_confirmation }) {
  return request('/register', {
    method: 'POST',
    body: { name, email, password, password_confirmation },
  });
}

export async function loginUser(email, password) {
  const data = await request('/login', {
    method: 'POST',
    body: { email, password },
  });
  setAuthToken(data.token);
  setCurrentUser(data.user);
  window.dispatchEvent(new Event('rk-user-changed'));
  return data.user;
}

export async function logoutUser() {
  try {
    if (getAuthToken()) {
      await request('/logout', { method: 'POST' });
    }
  } catch {
    // Ignore logout network errors and clear local session
  } finally {
    clearAuthSession();
  }
}

export async function fetchCurrentUser() {
  if (!getAuthToken()) return null;
  try {
    const data = await request('/me');
    if (data?.user) {
      setCurrentUser(data.user);
      window.dispatchEvent(new Event('rk-user-changed'));
      return getCurrentUser();
    }
    return null;
  } catch {
    return null;
  }
}

export async function updateProfile({ name, username, bio, avatarFile }) {
  const formData = new FormData();
  formData.append('name', name);
  if (username !== undefined && username !== null) {
    formData.append('username', username);
  }
  formData.append('bio', bio || '');
  if (avatarFile) {
    formData.append('avatar', avatarFile);
  }

  const data = await request('/profile', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });

  if (data?.user) {
    setCurrentUser(data.user);
    window.dispatchEvent(new Event('rk-user-changed'));
  }
  return data.user;
}

// ======================================================
// Writers & Follows
// ======================================================

export async function fetchWriters() {
  return request('/writers');
}

export async function toggleFollow(userId) {
  return request(`/writers/${userId}/follow`, { method: 'POST' });
}

// ======================================================
// Categories (Cerita & Artikel Seni)
// ======================================================

export async function fetchCategories() {
  return request('/categories');
}

export async function createCategory(name) {
  return request('/admin/categories', {
    method: 'POST',
    body: { name },
  });
}

export async function updateCategory(id, name) {
  return request(`/admin/categories/${id}`, {
    method: 'PUT',
    body: { name },
  });
}

export async function deleteCategory(id) {
  return request(`/admin/categories/${id}`, { method: 'DELETE' });
}

export async function fetchArtCategories() {
  return request('/art-categories');
}

export async function createArtCategory(name) {
  return request('/admin/art-categories', {
    method: 'POST',
    body: { name },
  });
}

export async function updateArtCategory(id, name) {
  return request(`/admin/art-categories/${id}`, {
    method: 'PUT',
    body: { name },
  });
}

export async function deleteArtCategory(id) {
  return request(`/admin/art-categories/${id}`, { method: 'DELETE' });
}

// ======================================================
// Cerita (Poems)
// ======================================================

export async function fetchPublishedPoems() {
  return request('/poems');
}

export async function fetchAllPoems() {
  return request('/editor/poems');
}

export async function fetchMyPoems() {
  return request('/my-poems');
}

export async function fetchPoemBySlug(slug) {
  return request(`/poems/${encodeURIComponent(slug)}`);
}

export async function createPoem({ title, category_id, excerpt, content, status, coverFile, coverUrl }) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('category_id', String(category_id));
  formData.append('excerpt', excerpt || '');
  formData.append('content', content);
  formData.append('status', status || 'published');
  if (coverFile) {
    formData.append('cover_image', coverFile);
  } else if (coverUrl) {
    formData.append('cover_image_url', coverUrl);
  }

  const data = await request('/poems', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return data.poem;
}

export async function updatePoem(id, { title, category_id, excerpt, content, status, coverFile, coverUrl }) {
  const formData = new FormData();
  formData.append('_method', 'PUT');
  formData.append('title', title);
  formData.append('category_id', String(category_id));
  formData.append('excerpt', excerpt || '');
  formData.append('content', content);
  formData.append('status', status || 'published');
  if (coverFile) {
    formData.append('cover_image', coverFile);
  } else if (coverUrl !== undefined) {
    formData.append('cover_image_url', coverUrl || '');
  }

  const data = await request(`/poems/${id}`, {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return data.poem;
}

export async function updatePoemStatus(id, status) {
  return request(`/poems/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function deletePoem(id) {
  return request(`/poems/${id}`, { method: 'DELETE' });
}

export async function togglePoemLike(poemId) {
  return request(`/poems/${poemId}/like`, { method: 'POST' });
}

export async function addPoemComment(poemId, body) {
  const data = await request(`/poems/${poemId}/comments`, {
    method: 'POST',
    body: { body },
  });
  return data.comment;
}

export async function deletePoemComment(commentId) {
  return request(`/comments/${commentId}`, { method: 'DELETE' });
}

// ======================================================
// Artikel Seni (Art Articles)
// ======================================================

export async function fetchPublishedArtArticles() {
  return request('/art-articles');
}

export async function fetchAllArtArticles() {
  return request('/editor/art-articles');
}

export async function fetchMyArtArticles() {
  return request('/my-art-articles');
}

export async function fetchArtArticleBySlug(slug) {
  return request(`/art-articles/${encodeURIComponent(slug)}`);
}

export async function createArtArticle({
  title,
  category_id,
  art_medium,
  excerpt,
  content,
  status,
  coverFile,
  coverUrl,
}) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('category_id', String(category_id));
  formData.append('art_medium', art_medium || '');
  formData.append('excerpt', excerpt || '');
  formData.append('content', content);
  if (status) formData.append('status', status);
  if (coverFile) {
    formData.append('cover_image_file', coverFile);
  } else if (coverUrl) {
    formData.append('cover_image', coverUrl);
  }

  const data = await request('/art-articles', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return data.article;
}

export async function updateArtArticle(
  id,
  { title, category_id, art_medium, excerpt, content, status, coverFile, coverUrl }
) {
  const formData = new FormData();
  formData.append('_method', 'PUT');
  formData.append('title', title);
  formData.append('category_id', String(category_id));
  formData.append('art_medium', art_medium || '');
  formData.append('excerpt', excerpt || '');
  formData.append('content', content);
  if (status) formData.append('status', status);
  if (coverFile) {
    formData.append('cover_image_file', coverFile);
  } else if (coverUrl !== undefined) {
    formData.append('cover_image', coverUrl || '');
  }

  const data = await request(`/art-articles/${id}`, {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return data.article;
}

export async function reviewArtArticle(id, status, review_note = '') {
  const data = await request(`/art-articles/${id}/review`, {
    method: 'POST',
    body: { status, review_note },
  });
  return data.article;
}

export async function deleteArtArticle(id) {
  return request(`/art-articles/${id}`, { method: 'DELETE' });
}

export async function toggleArtLike(articleId) {
  return request(`/art-articles/${articleId}/like`, { method: 'POST' });
}

export async function addArtComment(articleId, body) {
  const data = await request(`/art-articles/${articleId}/comments`, {
    method: 'POST',
    body: { body },
  });
  return data.comment;
}

export async function deleteArtComment(commentId) {
  return request(`/art-comments/${commentId}`, { method: 'DELETE' });
}

// ======================================================
// Admin Users
// ======================================================

export async function fetchAdminUsers() {
  return request('/admin/users');
}

export async function updateUserRole(userId, role) {
  return request(`/admin/users/${userId}/role`, {
    method: 'PATCH',
    body: { role },
  });
}

export async function deleteUser(userId) {
  return request(`/admin/users/${userId}`, { method: 'DELETE' });
}
