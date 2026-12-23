import styles from "./TaskList.module.css";

const statusLabels = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
};

function utcDate(value) {
  return value ? String(value).slice(0, 10) : "";
}

function isOverdue(task) {
  return task.status !== "completed" && task.dueDate && new Date(task.dueDate).getTime() < Date.now();
}

export default function TaskList({ tasks, loading, error, onRetry, onEdit, onDelete, onStatusChange }) {
  if (loading) return <p className={styles.state} aria-live="polite">Loading tasks…</p>;
  if (error) return (
    <div className={styles.state} role="alert">
      <p>{error}</p>
      <button type="button" onClick={onRetry}>Retry</button>
    </div>
  );
  if (!tasks.length) return <p className={styles.state}>No tasks match this view. Create one or clear the filters.</p>;

  return (
    <div className={styles.table} role="table" aria-label="Tasks">
      <div className={styles.header} role="row">
        <span role="columnheader">Due</span>
        <span role="columnheader">Task</span>
        <span role="columnheader">Priority</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Actions</span>
      </div>
      {tasks.map((task) => (
        <article className={`${styles.row}${isOverdue(task) ? ` ${styles.overdue}` : ""}`} role="row" key={task.id}>
          <time className={styles.due} dateTime={utcDate(task.dueDate)}>
            {task.dueDate ? utcDate(task.dueDate).replaceAll("-", " / ") : "—"}
          </time>
          <div className={styles.task}>
            <strong>{task.title}</strong>
            {task.description && <span>{task.description}</span>}
          </div>
          <span className={`${styles.priority} ${styles[task.priority]}`}>{task.priority}</span>
          <select
            className={styles.status}
            aria-label={`Status for ${task.title}`}
            value={task.status}
            onChange={(event) => onStatusChange(task, event.target.value)}
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <div className={styles.actions}>
            <button type="button" onClick={() => onEdit(task)}>Edit</button>
            <button type="button" onClick={() => onDelete(task)}>Delete</button>
          </div>
        </article>
      ))}
    </div>
  );
}
