import axios from "axios";

export const api = axios.create({ baseURL: "/api" });

export const portalPath = role =>
  ({ admin: "/admin/login", teacher: "/teacher/login", student: "/student/login", parent: "/parent/login" })[role] || "/login";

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

export const socketUrl = window.location.origin;
