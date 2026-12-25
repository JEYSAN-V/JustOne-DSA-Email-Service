const rawApiUrl = import.meta.env.VITE_API_URL;
const API_URL = rawApiUrl !== undefined ? rawApiUrl : "http://localhost:5000";

const AUTH_ENDPOINT_PREFIX = "/api/auth/";

export const apiUrl = (path) => `${API_URL}${path}`;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const getStoredToken = () => localStorage.getItem("token");

export const saveSession = ({ token, user }) => {
  if (token) {
    localStorage.setItem("token", token);
  }
  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
  }
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

export const isTokenExpired = (token) => {
  if (!token || typeof token !== "string") return true;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    if (typeof payload?.exp !== "number") return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return false;
  }
};

export const apiFetch = async (path, options = {}) => {
  const token = getStoredToken();
  const isAuthEndpoint = path.startsWith(AUTH_ENDPOINT_PREFIX);

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token && !isAuthEndpoint ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Please check your connection and try again.",
      0,
    );
  }

  let data = {};
  const contentType = response.headers?.get?.("content-type") || "";
  if (!contentType || contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  }

  if (response.status === 401 && !isAuthEndpoint) {
    clearSession();
  }

  if (!response.ok) {
    const fallbackMessage =
      response.status >= 500
        ? "The server is temporarily unavailable. Please try again in a moment."
        : "Request failed";
    throw new ApiError(data.message || fallbackMessage, response.status);
  }

  return data;
};
