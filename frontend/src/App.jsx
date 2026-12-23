import { useCallback, useEffect, useRef, useState } from "react";
import { clearSession, restoreSession, saveSession } from "./api/auth";
import { API_BASE_URL, getToken } from "./api/client";
import { createTask, deleteTask, getSummary, getTasks, updateTask } from "./api/tasks";
import AuthView from "./features/auth/AuthView";
import SummaryStrip from "./features/tasks/SummaryStrip";
import TaskDialog from "./features/tasks/TaskDialog";
import TaskList from "./features/tasks/TaskList";
import styles from "./App.module.css";

function readFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    search: params.get("search") || "",
    status: params.get("status") || "",
    priority: params.get("priority") || "",
    sortBy: params.get("sortBy") || "createdAt",
    order: params.get("order") || "desc",
    page: Math.max(1, Number(params.get("page")) || 1),
  };
}

function buildQuery(filters) {
  const params = new URLSearchParams();
  params.set("limit", "10");
  params.set("page", String(filters.page));
  params.set("sortBy", filters.sortBy);
  params.set("order", filters.order);
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  return params;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [filters, setFilters] = useState(readFilters);
  const [searchInput, setSearchInput] = useState(() => readFilters().search);
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dialogTask, setDialogTask] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const requestVersion = useRef(0);
  const searchRef = useRef(null);
  const deleteTimers = useRef(new Map());
  const pendingDeletes = useRef(new Set());

  useEffect(() => {
    let active = true;
    async function restore() {
      if (!getToken()) {
        if (active) setBooting(false);
        return;
      }
      try {
        const response = await restoreSession();
        if (active) setUser(response.user);
      } catch {
        clearSession();
      } finally {
        if (active) setBooting(false);
      }
    }
    restore();
    function unauthorized() {
      clearSession();
      setUser(null);
    }
    window.addEventListener("taskflow:unauthorized", unauthorized);
    return () => window.removeEventListener("taskflow:unauthorized", unauthorized);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => current.search === searchInput ? current : { ...current, search: searchInput, page: 1 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const params = buildQuery(filters);
    const url = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    window.history.replaceState({}, "", url);
  }, [filters]);

  useEffect(() => {
    function popState() {
      const next = readFilters();
      setFilters(next);
      setSearchInput(next.search);
    }
    window.addEventListener("popstate", popState);
    return () => window.removeEventListener("popstate", popState);
  }, []);

  useEffect(() => {
    function commitPendingDeletes() {
      const token = getToken();
      pendingDeletes.current.forEach((id) => {
        fetch(`${API_BASE_URL}/tasks/${id}`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          keepalive: true,
        });
      });
    }
    window.addEventListener("beforeunload", commitPendingDeletes);
    return () => window.removeEventListener("beforeunload", commitPendingDeletes);
  }, []);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    try {
      const [summaryResponse, taskResponse] = await Promise.all([
        getSummary(),
        getTasks(buildQuery(filters).toString()),
      ]);
      if (version !== requestVersion.current) return;
      setSummary(summaryResponse);
      setTasks(taskResponse.data);
      setTotal(taskResponse.pagination.total);
      setTotalPages(taskResponse.pagination.totalPages);
      if (filters.page > taskResponse.pagination.totalPages && taskResponse.pagination.totalPages > 0) {
        setFilters((current) => ({ ...current, page: taskResponse.pagination.totalPages }));
      }
    } catch (requestError) {
      if (version === requestVersion.current) setError(requestError.message);
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = window.setTimeout(() => {
      refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user, filters, refresh]);

  useEffect(() => {
    function shortcuts(event) {
      const typing = event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement;
      if (typing) return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        setDialogTask(null);
        setDialogOpen(true);
      }
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, []);

  function onSession(response) {
    saveSession(response.token);
    setUser(response.user);
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  function openCreate() {
    setDialogTask(null);
    setDialogOpen(true);
  }

  async function saveTask(body) {
    if (dialogTask) {
      await updateTask(dialogTask.id, body);
      setToast({ message: "Task updated.", error: false });
    } else {
      await createTask(body);
      setToast({ message: "Task created.", error: false });
    }
    await refresh();
  }

  async function changeStatus(task, status) {
    const previous = task.status;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status } : item));
    try {
      await updateTask(task.id, { status });
      await refresh();
    } catch (requestError) {
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status: previous } : item));
      setToast({ message: requestError.message, error: true });
    }
  }

  function removeTask(task) {
    setTasks((current) => current.filter((item) => item.id !== task.id));
    setToast({ message: `"${task.title}" deleted`, undo: () => undoDelete(task) });
    pendingDeletes.current.add(task.id);
    const timer = window.setTimeout(async () => {
      try {
        await deleteTask(task.id);
        pendingDeletes.current.delete(task.id);
        setToast({ message: "Task deleted.", error: false });
        deleteTimers.current.delete(task.id);
        if (tasks.length === 1 && filters.page > 1) {
          setFilters((current) => ({ ...current, page: current.page - 1 }));
        } else {
          await refresh();
        }
      } catch (requestError) {
        setToast({ message: requestError.message, error: true });
      }
    }, 5000);
    deleteTimers.current.set(task.id, timer);
  }

  function undoDelete(task) {
    const timer = deleteTimers.current.get(task.id);
    if (timer) window.clearTimeout(timer);
    deleteTimers.current.delete(task.id);
    pendingDeletes.current.delete(task.id);
    setTasks((current) => [task, ...current]);
    setToast({ message: "Deletion canceled.", error: false });
  }

  function setStatusFilter(status) {
    setFilters((current) => ({ ...current, status, page: 1 }));
  }

  if (booting) return <main className={styles.boot}>Restoring session…</main>;
  if (!user) return <AuthView onSession={onSession} />;

  return (
    <main className={styles.shell}>
      <header className={styles.topbar}>
        <button type="button" className={styles.brand} onClick={() => setStatusFilter("")}>TaskFlow</button>
        <div className={styles.account}>
          <span>{user.name}</span>
          <button type="button" onClick={logout}>Sign out</button>
        </div>
      </header>
      <section className={styles.workspace}>
        <div className={styles.headingRow}>
          <div>
            <p className={styles.kicker}>Departure board / active tasks</p>
            <h1>{filters.status ? `${filters.status.replaceAll("_", " ")} tasks` : "Today’s board"}</h1>
          </div>
          <button className={styles.newButton} type="button" onClick={openCreate}>New task <span>n</span></button>
        </div>
        <SummaryStrip summary={summary} onFilterStatus={setStatusFilter} />
        <section className={styles.controls} aria-label="Task filters">
          <label className={styles.search}>
            <span>Search</span>
            <input ref={searchRef} type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search tasks…" autoComplete="off" />
          </label>
          <label>
            <span>Status</span>
            <select value={filters.status} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <label>
            <span>Priority</span>
            <select value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value, page: 1 }))}>
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            <span>Sort</span>
            <select value={filters.sortBy} onChange={(event) => setFilters((current) => ({ ...current, sortBy: event.target.value, page: 1 }))}>
              <option value="createdAt">Created</option>
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
              <option value="title">Title</option>
            </select>
          </label>
          <button className={styles.order} type="button" onClick={() => setFilters((current) => ({ ...current, order: current.order === "asc" ? "desc" : "asc", page: 1 }))}>
            {filters.order === "asc" ? "↑ Asc" : "↓ Desc"}
          </button>
        </section>
        <TaskList
          tasks={tasks}
          loading={loading}
          error={error}
          onRetry={refresh}
          onEdit={(task) => { setDialogTask(task); setDialogOpen(true); }}
          onDelete={removeTask}
          onStatusChange={changeStatus}
        />
        {totalPages > 1 && (
          <nav className={styles.pagination} aria-label="Task pages">
            <button type="button" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
            <span>Page {filters.page} / {totalPages} · {total} tasks</span>
            <button type="button" disabled={filters.page >= totalPages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
          </nav>
        )}
      </section>
      {dialogOpen && <TaskDialog task={dialogTask} onClose={() => setDialogOpen(false)} onSave={saveTask} />}
      {toast && (
        <div className={`${styles.toast}${toast.error ? ` ${styles.error}` : ""}`} role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undo && <button type="button" onClick={toast.undo}>Undo</button>}
          {!toast.undo && <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>×</button>}
        </div>
      )}
    </main>
  );
}
