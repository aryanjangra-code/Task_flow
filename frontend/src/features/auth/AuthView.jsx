import { useState } from "react";
import { login, register } from "../../api/auth";
import styles from "./AuthView.module.css";

export default function AuthView({ onSession }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setError("");
    setSubmitting(true);
    try {
      const response = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password });
      onSession(response);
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
    <main className={styles.authShell}>
      <header className={styles.brand}>TaskFlow</header>
      <section className={styles.panel} aria-labelledby="auth-heading">
        <p className={styles.kicker}>Task board</p>
        <h1 id="auth-heading">{isRegister ? "Create account" : "Sign in"}</h1>
        <form onSubmit={submit} noValidate>
          {isRegister && (
            <label>
              Name
              <input name="name" value={form.name} onChange={updateField} autoComplete="name" required />
              {errors.name && <span className={styles.fieldError}>{errors.name}</span>}
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={updateField} autoComplete="email" spellCheck={false} required />
            {errors.email && <span className={styles.fieldError}>{errors.email}</span>}
          </label>
          <label>
            Password
            <input name="password" type="password" value={form.password} onChange={updateField} autoComplete={isRegister ? "new-password" : "current-password"} required />
            {errors.password && <span className={styles.fieldError}>{errors.password}</span>}
          </label>
          {error && <p className={styles.formError} role="alert">{error}</p>}
          <button className={styles.primary} type="submit" disabled={submitting}>
            {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <button
          className={styles.switch}
          type="button"
          onClick={() => setMode(isRegister ? "login" : "register")}
        >
          {isRegister ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </section>
    </main>
  );
}
