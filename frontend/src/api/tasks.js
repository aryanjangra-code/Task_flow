import { apiRequest } from "./client";

export function getSummary() {
  return apiRequest("/dashboard/summary");
}

export function getTasks(query) {
  return apiRequest(`/tasks?${query}`);
}

export function createTask(body) {
  return apiRequest("/tasks", { method: "POST", body: JSON.stringify(body) });
}

export function updateTask(id, body) {
  return apiRequest(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteTask(id) {
  return apiRequest(`/tasks/${id}`, { method: "DELETE" });
}
