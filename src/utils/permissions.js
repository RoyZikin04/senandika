export const ROLES = {
  ADMIN: 'admin',
  EDITOR: 'editor',
  USER: 'pengguna',
};

export const ROLE_LABELS = {
  admin: 'Admin',
  editor: 'Editor',
  pengguna: 'Pengguna',
};

export const ROLE_BADGE_CLASSES = {
  admin: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800/50',
  editor: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:border-sky-800/50',
  pengguna: 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800/60 dark:text-stone-300 dark:border-stone-700',
};

export const ART_STATUS = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
};

export const ART_STATUS_META = {
  published: {
    label: 'Terbit',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
  },
  pending_review: {
    label: 'Menunggu Review',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400',
  },
  rejected: {
    label: 'Perlu Revisi',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
  },
  draft: {
    label: 'Draf',
    badgeClass: 'bg-stone-100 text-stone-600 dark:bg-[#151515] dark:text-stone-400',
  },
};

export function normalizeRole(role) {
  if (!role || role === 'user' || role === 'reader' || role === 'writer') {
    return ROLES.USER;
  }
  if (role === ROLES.ADMIN || role === ROLES.EDITOR || role === ROLES.USER) {
    return role;
  }
  return ROLES.USER;
}

export function hasRole(user, allowedRoles = []) {
  if (!user) return false;
  const currentRole = normalizeRole(user.role);
  return allowedRoles.includes(currentRole);
}

export function isAdmin(user) {
  return Boolean(user) && normalizeRole(user.role) === ROLES.ADMIN;
}

export function isEditorOrAdmin(user) {
  return hasRole(user, [ROLES.EDITOR, ROLES.ADMIN]);
}

export function canPublishArtDirectly(user) {
  return isEditorOrAdmin(user);
}

export function canEditArtArticle(user, article) {
  if (!user || !article) return false;
  if (isEditorOrAdmin(user)) return true;
  const ownerId = article.author_id ?? article.user_id;
  return Number(ownerId) === Number(user.id);
}

export function canDeleteArtArticle(user, article) {
  return canEditArtArticle(user, article);
}

export function canModeratePoem(user, poem) {
  if (!user || !poem) return false;
  if (isEditorOrAdmin(user)) return true;
  const ownerId = poem.author_id ?? poem.user_id;
  return Number(ownerId) === Number(user.id);
}
