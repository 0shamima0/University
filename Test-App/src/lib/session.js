const ADMIN_KEY = "ciet_admin_session";
const STUDENT_KEY = "ciet_student_session";

export function saveAdminSession(data) {
  localStorage.setItem(ADMIN_KEY, JSON.stringify(data));
}

export function saveStudentSession(data) {
  localStorage.setItem(STUDENT_KEY, JSON.stringify(data));
}

export function getAdminSessionCache() {
  return readJson(ADMIN_KEY);
}

export function getStudentSessionCache() {
  return readJson(STUDENT_KEY);
}

export function clearAdminSessionCache() {
  localStorage.removeItem(ADMIN_KEY);
}

export function clearStudentSessionCache() {
  localStorage.removeItem(STUDENT_KEY);
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
