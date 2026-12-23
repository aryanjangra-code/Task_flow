import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

vi.mock("../src/api/client", () => ({
  getToken: vi.fn(),
}));

vi.mock("../src/api/auth", () => ({
  clearSession: vi.fn(),
  restoreSession: vi.fn(),
  saveSession: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../src/api/tasks", () => ({
  createTask: vi.fn(),
  deleteTask: vi.fn(),
  getSummary: vi.fn(),
  getTasks: vi.fn(),
  updateTask: vi.fn(),
}));

import { getToken } from "../src/api/client";
import { register } from "../src/api/auth";
import { restoreSession, saveSession } from "../src/api/auth";
import { createTask, deleteTask, getSummary, getTasks } from "../src/api/tasks";

const task = {
  id: "507f1f77bcf81c0000000001",
  title: "Prepare interview",
  description: "Review the API",
  status: "pending",
  priority: "high",
  dueDate: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/");
  getSummary.mockResolvedValue({
    total: 1,
    pending: 1,
    in_progress: 0,
    completed: 0,
    overdue: 0,
    dueToday: 0,
  });
  getTasks.mockResolvedValue({
    data: [task],
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
  createTask.mockResolvedValue({ task: { ...task, id: "2", title: "New task" } });
  deleteTask.mockResolvedValue(null);
  restoreSession.mockResolvedValue({ user: { id: "u1", name: "Alex", email: "alex@example.com" } });
  register.mockResolvedValue({ token: "token", user: { id: "u1", name: "Alex", email: "alex@example.com" } });
});

describe("TaskFlow flows", () => {
  it("registers and opens the workspace", async () => {
    getToken.mockReturnValue(null);
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: /new here/i }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Alex Student" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "student123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(saveSession).toHaveBeenCalledWith("token"));
    expect(await screen.findByText("Today’s board")).toBeInTheDocument();
  });

  it("creates and schedules deletion of a task", async () => {
    getToken.mockReturnValue("token");
    render(<App />);

    await screen.findByText(task.title);
    fireEvent.click(screen.getByRole("button", { name: /new task/i }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New task" } });
    fireEvent.click(screen.getByText("Create task").closest("button"));

    await waitFor(() => expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ title: "New task" })));

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByText(/deleted/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText(task.title)).toBeInTheDocument();
  });
});
