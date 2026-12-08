import { useMemo, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import TextField from "../components/TextField";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { validateLoginForm } from "../utils/validation";
import "../components/forms.css";
import "./Register.css"; 
import { useDocumentTitle } from "../utils/useDocumentTitle";

const INITIAL_VALUES = { email: "", password: "" };

export default function Login() {
  useDocumentTitle("Log in");
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const location = useLocation();
  // Send the visitor back to the page that asked them to log in (see ProtectedRoute).
  const redirectTo = location.state?.from?.pathname || "/";

  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const errors = useMemo(() => validateLoginForm(values), [values]);

  
  const getError = (field) => (touched[field] || submitted ? errors[field] : "");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setServerError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);

    const invalidFields = Object.keys(errors);
    if (invalidFields.length > 0) {
      document.getElementById(invalidFields[0])?.focus();
      return;
    }

    try {
      setIsSubmitting(true);
      setServerError("");
      await login(values.email.trim().toLowerCase(), values.password);
      // Nothing else to do: once the user is set, the <Navigate> below redirects.
    } catch (err) {
      setServerError(getErrorMessage(err, "Could not log in. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Waiting to learn whether a saved session is still valid: show nothing yet.
  if (authLoading) return null;
  // Already logged in (or just logged in): leave the login page.
  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  return (
    <div className="register-page">
      <section className="register-card">
        <header className="register-header">
          <span className="brand">PICKIFY</span>
          <h1>Log in</h1>
          <p>Welcome back! Enter your university email and password.</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert-error" role="alert">{serverError}</div>
          )}

          <TextField
            id="email"
            name="email"
            type="email"
            label="University email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={getError("email")}
            placeholder="name@university.edu.eg"
            autoComplete="email"
          />

          <PasswordInput
            id="password"
            name="password"
            label="Password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={getError("password")}
            placeholder="Enter your password"
            autoComplete="current-password"
          />

          <button type="submit" className="submit-btn" disabled={isSubmitting}>
            {isSubmitting ? "Logging in..." : "Log in"}
          </button>

          <p className="login-hint">
            New to PICKIFY? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </section>
    </div>
  );
}