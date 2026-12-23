import { apiRequest, setToken } from "./client";

export async function login(credentials) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
    protected: false,
  });
}

export async function register(details) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(details),
    protected: false,
  });
}

export function restoreSession() {
  return apiRequest("/auth/me");
}

export function saveSession(token) {
  setToken(token);
}

export function clearSession() {
  setToken(null);
}
