import axios from "axios";

const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export const apiBaseUrl = rawApiUrl ? `${rawApiUrl}/api` : "/api";
export const socketUrl = rawApiUrl || window.location.origin;
export const fileUrl = path => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return rawApiUrl ? `${rawApiUrl}${path}` : path;
};

export const api = axios.create({ baseURL: apiBaseUrl });

const rawAdminPath = (import.meta.env.VITE_ADMIN_PORTAL_PATH || "/console-gate").trim();
export const adminPortalPath = rawAdminPath.startsWith("/") ? rawAdminPath : `/${rawAdminPath}`;

export const portalPath = role =>
  ({ admin: adminPortalPath, accountant: "/accountant/login", teacher: "/teacher/login", student: "/student/login", parent: "/parent/login", librarian: "/librarian/login" })[role] || "/login";

api.interceptors.request.use(config => {
  const token = localStorage.getItem("ss_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const url = error.config?.url || "";
    const isAuthFlow =
      url.includes("/auth/admin/login") ||
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/forgot-password") ||
      url.includes("/auth/reset-password");
    if (error.response?.status === 401 && !isAuthFlow && !url.includes("/admissions")) {
      localStorage.removeItem("ss_token");
      localStorage.removeItem("ss_user");
      localStorage.removeItem("ss_scope");
      localStorage.removeItem("ss_portal");
      window.dispatchEvent(new CustomEvent("ss-unauthorized"));
    }
    return Promise.reject(error);
  },
);
