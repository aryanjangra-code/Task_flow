import { useEffect, useRef, useState } from "react";
import styles from "./TaskDialog.module.css";

function dueDateValue(task) {
  return task?.dueDate ? String(task.dueDate).slice(0, 10) : "";
}

export default function TaskDialog({ task, onClose, onSave }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "pending",
    priority: task?.priority || "medium",
    dueDate: dueDateValue(task),
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog?.showModal) dialog.showModal();
    titleRef.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setError("");
    const validation = {};
    if (!form.title.trim()) validation.title = "A task title is required.";
    if (form.title.trim().length > 120) validation.title = "Keep the title to 120 characters or fewer.";
    if (form.description.length > 1000) validation.description = "Keep the description to 1000 characters or fewer.";
    if (Object.keys(validation).length) {
      setErrors(validation);
      titleRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
      };
      if (form.dueDate) body.dueDate = form.dueDate;
      await onSave(body);
      onClose();
    } catch (requestError) {
      if (requestError.errors?.length) {
        setErrors(Object.fromEntries(requestError.errors.map((item) => [item.field, item.message])));
      } else {
        setError(requestError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="task-dialog-title" onCancel={onClose}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.heading}>
          <h2 id="task-dialog-title">{task ? "Edit task" : "New task"}</h2>
          <button className={styles.close} type="button" aria-label="Close dialog" onClick={onClose}>×</button>
        </div>
        <label>
          Title
          <input ref={titleRef} name="title" value={form.title} onChange={update} maxLength={120} required />
          {errors.title && <span className={styles.fieldError}>{errors.title}</span>}
        </label>
        <label>
          Description
          <textarea name="description" value={form.description} onChange={update} maxLength={1000} rows={4} />
          {errors.description && <span className={styles.fieldError}>{errors.description}</span>}
        </label>
        <div className={styles.row}>
          <label>
            Status
            <select name="status" value={form.status} onChange={update}>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <label>
            Priority
            <select name="priority" value={form.priority} onChange={update}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label>
          Due date
          <input name="dueDate" type="date" value={form.dueDate} onChange={update} />
          {errors.dueDate && <span className={styles.fieldError}>{errors.dueDate}</span>}
        </label>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={submitting}>{submitting ? "Saving…" : task ? "Save changes" : "Create task"}</button>
        </div>
      </form>
    </dialog>
  );
}
