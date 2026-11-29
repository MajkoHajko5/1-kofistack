// =========================================================
// Jednoduché úložisko pre demo (bez backendu)
// - používateľ a predmety: localStorage
// - súbory (PDF a pod.): IndexedDB v prehliadači, prežijú aj obnovenie stránky
// Neskôr sa tieto funkcie nahradia volaniami na backend.
// =========================================================

const USER_KEY = 'sf_user';
const USERS_KEY = 'sf_users';

const readJSON = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* plné úložisko alebo súkromný režim – ignorujeme */
  }
};

// ---------- Používateľ ----------
function nameFromEmail(email) {
  const part = email.split('@')[0].split(/[._-]/)[0] || 'študent';
  return part.charAt(0).toUpperCase() + part.slice(1);
}

export function getUser() {
  return readJSON(USER_KEY, null);
}

export function registerUser(name, email) {
  const users = readJSON(USERS_KEY, {});
  const user = { name: name.trim(), email: email.trim().toLowerCase() };
  users[user.email] = user;
  writeJSON(USERS_KEY, users);
  writeJSON(USER_KEY, user);
  return user;
}

export function loginUser(email) {
  const key = email.trim().toLowerCase();
  const users = readJSON(USERS_KEY, {});
  const user = users[key] || { name: nameFromEmail(key), email: key };
  writeJSON(USER_KEY, user);
  return user;
}

export function logoutUser() {
  localStorage.removeItem(USER_KEY);
}

// ---------- Predmety ----------
const subjectsKey = (email) => `sf_subjects_${email}`;

export function getSubjects(email) {
  return readJSON(subjectsKey(email), []);
}

export function saveSubjects(email, subjects) {
  writeJSON(subjectsKey(email), subjects);
}

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// ---------- Súbory (IndexedDB) ----------
const DB_NAME = 'studyforge';
const STORE = 'files';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('subjectId', 'subjectId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const store = t.objectStore(STORE);
        const result = fn(store);
        t.oncomplete = () => resolve(result?.result ?? result);
        t.onerror = () => reject(t.error);
      })
  );
}

export async function addFiles(subjectId, fileList) {
  const records = Array.from(fileList).map((file) => ({
    id: newId(),
    subjectId,
    name: file.name,
    size: file.size,
    type: file.type,
    addedAt: Date.now(),
    blob: file,
  }));
  await tx('readwrite', (store) => records.forEach((r) => store.put(r)));
  return records;
}

export async function getFiles(subjectId) {
  const files = await tx('readonly', (store) => store.index('subjectId').getAll(subjectId));
  return (files || []).sort((a, b) => b.addedAt - a.addedAt);
}

export function deleteFile(id) {
  return tx('readwrite', (store) => store.delete(id));
}

export async function deleteFilesOfSubject(subjectId) {
  const files = await getFiles(subjectId);
  await tx('readwrite', (store) => files.forEach((f) => store.delete(f.id)));
}
