import styles from "./SummaryStrip.module.css";

const statuses = [
  ["total", "total", "Total"],
  ["pending", "pending", "Pending"],
  ["in_progress", "in_progress", "In progress"],
  ["completed", "completed", "Completed"],
];

export default function SummaryStrip({ summary, onFilterStatus }) {
  if (!summary) return null;
  return (
    <section className={styles.strip} aria-label="Task summary">
      {statuses.map(([key, value, label]) => (
        key === "total" ? (
          <button key={key} type="button" className={styles.cell} onClick={() => onFilterStatus("")}>
            <strong>{summary[key] ?? 0}</strong>
            <span>{label}</span>
          </button>
        ) : (
          <button
            key={key}
            type="button"
            className={styles.cell}
            onClick={() => onFilterStatus(value)}
          >
            <strong>{summary[key] ?? 0}</strong>
            <span>{label}</span>
          </button>
        )
      ))}
      <div className={styles.cell}>
        <strong>{summary.overdue ?? 0}</strong>
        <span>Overdue</span>
      </div>
      <div className={styles.cell}>
        <strong>{summary.dueToday ?? 0}</strong>
        <span>Due today</span>
      </div>
    </section>
  );
}
