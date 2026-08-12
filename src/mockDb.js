// RuangKata - Local Mock Database
// Compatible with the current Cerpen/Story UI

const initialCategories = [
  { id: 1, name: "Asmara", slug: "asmara" },
  { id: 2, name: "Refleksi", slug: "refleksi" },
  { id: 3, name: "Filosofi", slug: "filosofi" },
  { id: 4, name: "Sosial", slug: "sosial" },
  { id: 5, name: "Kehidupan", slug: "kehidupan" },
  { id: 6, name: "Alam", slug: "alam" },
  { id: 7, name: "Kesedihan", slug: "kesedihan" },
  { id: 8, name: "Harapan", slug: "harapan" }
];

const initialUsers = [];
const initialPoems = [];
const initialLikes = [];
const initialComments = [];

export function initDb() {
  if (!localStorage.getItem("rk_categories")) {
    localStorage.setItem("rk_categories", JSON.stringify(initialCategories));
  }

  if (!localStorage.getItem("rk_users")) {
    localStorage.setItem("rk_users", JSON.stringify(initialUsers));
  }

  if (!localStorage.getItem("rk_poems")) {
    localStorage.setItem("rk_poems", JSON.stringify(initialPoems));
  }

  if (!localStorage.getItem("rk_likes")) {
    localStorage.setItem("rk_likes", JSON.stringify(initialLikes));
  }

  if (!localStorage.getItem("rk_comments")) {
    localStorage.setItem("rk_comments", JSON.stringify(initialComments));
  }
}

// ======================================================
// Current User
// ======================================================

export function getCurrentUser() {
  const user = localStorage.getItem("rk_current_user");
  return user ? JSON.parse(user) : null;
}

export function setCurrentUser(user) {
  if (user) {
    localStorage.setItem("rk_current_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("rk_current_user");
  }
}

// ======================================================
// Users / Authentication
// ======================================================

export function getUsers() {
  try {
    return JSON.parse(localStorage.getItem("rk_users") || "[]");
  } catch {
    return [];
  }
}

export function loginUser(email, password) {
  if (!email) return null;

  const normalizedEmail = email.trim().toLowerCase();
  const users = getUsers();

  let user = users.find(
    (u) => u.email && u.email.toLowerCase() === normalizedEmail
  );

  // Existing user
  if (user) {
    if (user.password && password && user.password !== password) {
      return null;
    }

    setCurrentUser(user);
    return user;
  }

  // Register automatically when account does not exist.
  const newUser = {
    id: users.length > 0
      ? Math.max(...users.map((u) => Number(u.id) || 0)) + 1
      : 1,
    name: normalizedEmail.split("@")[0],
    username: normalizedEmail.split("@")[0],
    email: normalizedEmail,
    password: password || "password",
    avatar: "",
    bio: "",
    social_links: "",
    role: "user"
  };

  users.push(newUser);
  localStorage.setItem("rk_users", JSON.stringify(users));
  setCurrentUser(newUser);

  return newUser;
}

// ======================================================
// Categories
// ======================================================

export function getCategories() {
  try {
    return JSON.parse(
      localStorage.getItem("rk_categories") || "[]"
    );
  } catch {
    return [];
  }
}

// ======================================================
// Stories / Cerpen
// ======================================================

function getPoemsStorage() {
  try {
    return JSON.parse(
      localStorage.getItem("rk_poems") || "[]"
    );
  } catch {
    return [];
  }
}

function savePoemsStorage(poems) {
  localStorage.setItem("rk_poems", JSON.stringify(poems));
}

function getLikesStorage() {
  try {
    return JSON.parse(localStorage.getItem("rk_likes") || "[]");
  } catch {
    return [];
  }
}

function getCommentsStorage() {
  try {
    return JSON.parse(localStorage.getItem("rk_comments") || "[]");
  } catch {
    return [];
  }
}

function hydrateComment(comment) {
  const users = getUsers();
  const author = users.find((u) => Number(u.id) === Number(comment.user_id));

  return {
    ...comment,
    user: author || {
      id: comment.user_id,
      name: comment.user_name || "Pengguna"
    }
  };
}

function enrichPoem(poem) {
  const users = getUsers();
  const categories = getCategories();
  const likes = getLikesStorage();

  const writer =
    users.find((u) => Number(u.id) === Number(poem.author_id)) ||
    users.find((u) => Number(u.id) === Number(poem.user_id)) || {
      id: poem.user_id || 0,
      name: "Penulis",
      username: "",
      email: "",
      avatar: "",
      bio: "",
      social_links: "",
      role: "user"
    };

  const category =
    categories.find((c) => Number(c.id) === Number(poem.category_id)) || {
      id: poem.category_id || 0,
      name: "Kategori",
      slug: ""
    };

  const poemLikes = likes.filter(
    (like) => Number(like.poem_id) === Number(poem.id)
  );

  const likers = poemLikes
    .map((like) => users.find((u) => Number(u.id) === Number(like.user_id)))
    .filter(Boolean);

  return {
    ...poem,
    writer,
    category,
    likers,
    likes_count: poemLikes.length
  };
}

function createSlug(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getPoems() {
  return getPoemsStorage().map(enrichPoem);
}

export function savePoem(data) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return null;
  }

  const poems = getPoemsStorage();

  const baseSlug = createSlug(data.title);
  let slug = baseSlug || `cerita-${Date.now()}`;

  let counter = 1;

  while (poems.some((poem) => poem.slug === slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  const newPoem = {
    id: poems.length > 0
      ? Math.max(...poems.map((p) => Number(p.id) || 0)) + 1
      : 1,

    user_id: currentUser.id,
    author_id: currentUser.id,

    title: data.title,
    slug,

    category_id: Number(data.category_id),
    excerpt: data.excerpt || "",
    content: data.content || "",

    status: data.status || "published",

    views: 0,

    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),

    published_at:
      data.status === "published"
        ? new Date().toISOString()
        : null
  };

  poems.push(newPoem);
  savePoemsStorage(poems);

  return newPoem;
}

export function getMyPoems() {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return [];
  }

  return getPoemsStorage()
    .filter(
      (poem) =>
        Number(poem.user_id) === Number(currentUser.id) ||
        Number(poem.author_id) === Number(currentUser.id)
    )
    .map(enrichPoem);
}

export function deletePoem(id) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return false;
  }

  const poems = getPoemsStorage();

  const target = poems.find(
    (poem) => Number(poem.id) === Number(id)
  );

  if (!target) {
    return false;
  }

  const isOwner =
    Number(target.user_id) === Number(currentUser.id) ||
    Number(target.author_id) === Number(currentUser.id);

  if (!isOwner) {
    return false;
  }

  const filtered = poems.filter(
    (poem) => Number(poem.id) !== Number(id)
  );

  savePoemsStorage(filtered);

  return true;
}

// ======================================================
// Compatibility helpers
// ======================================================

export function getPoemBySlug(slug) {
  const poem = getPoemsStorage().find((poem) => poem.slug === slug);
  return poem ? enrichPoem(poem) : null;
}

export function getPublishedPoems() {
  return getPoemsStorage()
    .filter((poem) => poem.status === "published")
    .map(enrichPoem);
}

export function toggleLike(poemId) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return false;
  }

  let likes = [];

  try {
    likes = JSON.parse(
      localStorage.getItem("rk_likes") || "[]"
    );
  } catch {
    likes = [];
  }

  const existingIndex = likes.findIndex(
    (like) =>
      Number(like.poem_id) === Number(poemId) &&
      Number(like.user_id) === Number(currentUser.id)
  );

  if (existingIndex >= 0) {
    likes.splice(existingIndex, 1);
    localStorage.setItem("rk_likes", JSON.stringify(likes));
    return false;
  }

  likes.push({
    id: likes.length + 1,
    poem_id: Number(poemId),
    user_id: Number(currentUser.id)
  });

  localStorage.setItem("rk_likes", JSON.stringify(likes));

  return true;
}

export function getComments(poemId) {
  try {
    const comments = getCommentsStorage();

    return comments
      .filter(
        (comment) =>
          Number(comment.poem_id) === Number(poemId)
      )
      .map(hydrateComment);
  } catch {
    return [];
  }
}

export function addComment(poemId, content) {
  const currentUser = getCurrentUser();

  if (!currentUser || !content?.trim()) {
    return null;
  }

  let comments = [];

  try {
    comments = JSON.parse(
      localStorage.getItem("rk_comments") || "[]"
    );
  } catch {
    comments = [];
  }

  const comment = {
    id: comments.length + 1,
    poem_id: Number(poemId),
    user_id: Number(currentUser.id),
    user_name: currentUser.name,
    content: content.trim(),
    created_at: new Date().toISOString(),
    user: {
      id: currentUser.id,
      name: currentUser.name
    }
  };

  comments.push(comment);

  localStorage.setItem(
    "rk_comments",
    JSON.stringify(comments)
  );

  return comment;
}

export function deleteComment(commentId) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    return false;
  }

  let comments = [];

  try {
    comments = JSON.parse(
      localStorage.getItem("rk_comments") || "[]"
    );
  } catch {
    return false;
  }

  const target = comments.find(
    (comment) => Number(comment.id) === Number(commentId)
  );

  if (!target) {
    return false;
  }

  if (Number(target.user_id) !== Number(currentUser.id)) {
    return false;
  }

  comments = comments.filter(
    (comment) => Number(comment.id) !== Number(commentId)
  );

  localStorage.setItem(
    "rk_comments",
    JSON.stringify(comments)
  );

  return true;
}