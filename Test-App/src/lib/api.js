const API_HOST =
  typeof window !== "undefined" && window.location.hostname
    ? window.location.hostname
    : "127.0.0.1";

const API_BASE = `http://${API_HOST}:8000/api`;

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : { success: false, message: "Unexpected server response." };

  if (!response.ok || payload.success === false) {
    const detail = getErrorDetail(payload.errors);
    const error = new Error(detail || payload.message || "Request failed.");
    error.status = response.status;
    error.errors = payload.errors || null;
    error.data = payload.data || null;
    throw error;
  }

  return payload.data;
}

export async function apiRequest(path, options = {}) {
  const config = {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== "string") {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${path}`, config);
  return parseResponse(response);
}

export const homeApi = {
  getDepartments: () => apiRequest("/home/departments/"),
  getSemesters: () => apiRequest("/home/semesters/"),
  applyNow: (body) => apiRequest("/home/apply/", { method: "POST", body }),
  getNotices: () => apiRequest("/home/notices/"),
  getRoutine: (params = {}) =>
    apiRequest(`/home/routine/${toQueryString(params)}`),
  searchResults: (params) =>
    apiRequest(`/home/results/search/${toQueryString(params)}`),
};

export const adminApi = {
  login: (body) => apiRequest("/admin-panel/login/", { method: "POST", body }),
  logout: () => apiRequest("/admin-panel/logout/", { method: "POST" }),
  session: () => apiRequest("/admin-panel/session/"),
  dashboard: () => apiRequest("/admin-panel/dashboard/"),
  getApplicants: (params = {}) =>
    apiRequest(`/admin-panel/applicants/${toQueryString(params)}`),
  updateApplicant: (applicationNo, body) =>
    apiRequest(`/admin-panel/applicants/${applicationNo}/`, { method: "PATCH", body }),
  deleteApplicant: (applicationNo) =>
    apiRequest(`/admin-panel/applicants/${applicationNo}/`, { method: "DELETE" }),
  getStudents: (params = {}) =>
    apiRequest(`/admin-panel/students/${toQueryString(params)}`),
  createStudent: (body) => apiRequest("/admin-panel/students/", { method: "POST", body }),
  updateStudent: (studentId, body) =>
    apiRequest(`/admin-panel/students/${studentId}/`, { method: "PATCH", body }),
  deleteStudent: (studentId) =>
    apiRequest(`/admin-panel/students/${studentId}/`, { method: "DELETE" }),
  getNotices: () => apiRequest("/admin-panel/notices/"),
  createNotice: (body) => apiRequest("/admin-panel/notices/", { method: "POST", body }),
  updateNotice: (noticeId, body) =>
    apiRequest(`/admin-panel/notices/${noticeId}/`, { method: "PATCH", body }),
  deleteNotice: (noticeId) =>
    apiRequest(`/admin-panel/notices/${noticeId}/`, { method: "DELETE" }),
  getRoutines: (params = {}) =>
    apiRequest(`/admin-panel/routines/${toQueryString(params)}`),
  createRoutine: (body) => apiRequest("/admin-panel/routines/", { method: "POST", body }),
  updateRoutine: (routineId, body) =>
    apiRequest(`/admin-panel/routines/${routineId}/`, { method: "PATCH", body }),
  deleteRoutine: (routineId) =>
    apiRequest(`/admin-panel/routines/${routineId}/`, { method: "DELETE" }),
  getResults: (params = {}) =>
    apiRequest(`/admin-panel/results/${toQueryString(params)}`),
  createResult: (body) => apiRequest("/admin-panel/results/", { method: "POST", body }),
  updateResult: (resultId, body) =>
    apiRequest(`/admin-panel/results/${resultId}/`, { method: "PATCH", body }),
  deleteResult: (resultId) =>
    apiRequest(`/admin-panel/results/${resultId}/`, { method: "DELETE" }),
  getOneTimeFees: (params = {}) =>
    apiRequest(`/admin-panel/one-time-fees/${toQueryString(params)}`),
  createOneTimeFee: (body) =>
    apiRequest("/admin-panel/one-time-fees/", { method: "POST", body }),
  updateOneTimeFee: (feeId, body) =>
    apiRequest(`/admin-panel/one-time-fees/${feeId}/`, { method: "PATCH", body }),
  deleteOneTimeFee: (feeId) =>
    apiRequest(`/admin-panel/one-time-fees/${feeId}/`, { method: "DELETE" }),
  getSemesterFees: (params = {}) =>
    apiRequest(`/admin-panel/semester-fees/${toQueryString(params)}`),
  createSemesterFee: (body) =>
    apiRequest("/admin-panel/semester-fees/", { method: "POST", body }),
  updateSemesterFee: (feeId, body) =>
    apiRequest(`/admin-panel/semester-fees/${feeId}/`, { method: "PATCH", body }),
  deleteSemesterFee: (feeId) =>
    apiRequest(`/admin-panel/semester-fees/${feeId}/`, { method: "DELETE" }),
  getFeeNotes: (params = {}) =>
    apiRequest(`/admin-panel/fee-notes/${toQueryString(params)}`),
  createFeeNote: (body) =>
    apiRequest("/admin-panel/fee-notes/", { method: "POST", body }),
  updateFeeNote: (noteId, body) =>
    apiRequest(`/admin-panel/fee-notes/${noteId}/`, { method: "PATCH", body }),
  deleteFeeNote: (noteId) =>
    apiRequest(`/admin-panel/fee-notes/${noteId}/`, { method: "DELETE" }),
};

export const studentApi = {
  login: (body) => apiRequest("/student/login/", { method: "POST", body }),
  logout: () => apiRequest("/student/logout/", { method: "POST" }),
  session: () => apiRequest("/student/session/"),
  dashboard: () => apiRequest("/student/dashboard/"),
  profile: () => apiRequest("/student/profile/"),
  results: () => apiRequest("/student/results/"),
  routine: (params = {}) => apiRequest(`/student/routine/${toQueryString(params)}`),
  fees: () => apiRequest("/student/fees/"),
  payOneTime: (feeIds) =>
    apiRequest("/student/fees/pay-one-time/", { method: "POST", body: { fee_ids: feeIds } }),
  paySemester: (feeIds) =>
    apiRequest("/student/fees/pay-semester/", { method: "POST", body: { fee_ids: feeIds } }),
};

export function toQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, value);
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function getErrorDetail(errors) {
  if (!errors || typeof errors !== "object") return "";
  const firstEntry = Object.entries(errors).find(([, value]) => Array.isArray(value) ? value.length : value);
  if (!firstEntry) return "";
  const [field, value] = firstEntry;
  if (Array.isArray(value) && value.length) {
    return field === "non_field_errors" ? String(value[0]) : `${field}: ${value[0]}`;
  }
  return field === "non_field_errors" ? String(value) : `${field}: ${value}`;
}

export { API_BASE };
