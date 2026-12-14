import axios from "axios";

const RAW_API_URL = (import.meta.env.VITE_API_backend_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");
// Accept the backend address with or without the trailing "/api".
export const API_URL = /\/api$/.test(RAW_API_URL) ? RAW_API_URL : `${RAW_API_URL}/api`;
export const BACKEND_ORIGIN = API_URL.replace(/\/api$/, "");

const ACCESS = "accessToken";
const REFRESH = "refreshToken";

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS);
  },
  get refresh() {
    return localStorage.getItem(REFRESH);
  },
  set(access, refresh) {
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = tokens.access;
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

async function refreshAccess() {
  if (!tokens.refresh) throw new Error("no refresh token");
  const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh: tokens.refresh });
  tokens.set(data.access, data.refresh);
  return data.access;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      try {
        refreshing = refreshing || refreshAccess();
        const access = await refreshing;
        refreshing = null;
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        refreshing = null;
        tokens.clear();
        window.dispatchEvent(new Event("auth:logout"));
        // Retry once without credentials (public endpoints still work).
        if (original.headers) delete original.headers.Authorization;
        original.skipAuth = true;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

/** Turn a DRF error response into one readable message. */
export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (!data) return error?.message === "Network Error" ? "Cannot reach the server. Is the backend running?" : fallback;
  if (typeof data === "string") return fallback;
  if (data.detail) return data.detail;
  if (data.error) return data.error;
  const first = Object.entries(data)[0];
  if (first) {
    const [field, value] = first;
    const msg = Array.isArray(value) ? value[0] : typeof value === "object" ? Object.values(value)[0] : value;
    return field === "non_field_errors" || field === "items" || field === "coupon_code" ? String(msg) : `${field.replace(/_/g, " ")}: ${msg}`;
  }
  return fallback;
}

/** Build multipart form data, skipping undefined/null values and non-file image strings. */
export function toFormData(values) {
  const fd = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) value.forEach((v) => fd.append(key, v));
    else if (typeof value === "boolean") fd.append(key, value ? "true" : "false");
    else fd.append(key, value);
  });
  return fd;
}

export default api;
