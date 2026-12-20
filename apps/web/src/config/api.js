const rawApiUrl = import.meta.env.VITE_API_URL;
const API_URL = rawApiUrl !== undefined ? rawApiUrl : "http://localhost:5000";

export const apiUrl = (path) => `${API_URL}${path}`;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const apiFetch = async (path, options = {}) => {
  const token = localStorage.getItem("token");
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(apiUrl(path), {
    ...options,
    headers,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  if (!response.ok) {
    throw new ApiError(data.message || "Request failed", response.status);
  }

  return data;
};
