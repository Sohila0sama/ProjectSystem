import { useState } from "react";
import PasswordInput from "./PasswordInput";
import { getErrorMessage } from "../api/api";
import { changeMyPassword } from "../api/profile";
import { validatePassword, validateConfirmPassword } from "../utils/validation";
import "./forms.css";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

function validate({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = "Current password is required.";
  const newError = validatePassword(newPassword);
  if (newError) errors.newPassword = newError;
  else if (newPassword === currentPassword) {
    errors.newPassword = "New password must be different from the current one.";
  }
  const confirmError = validateConfirmPassword(newPassword, confirmPassword);
  if (confirmError) errors.confirmPassword = confirmError;
  return errors;
}

/** "Change password" section of the Profile page. */
export default function ChangePasswordForm() {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");

  const errors = validate(values);
  const getError = (field) => (touched[field] || submitted ? errors[field] : "");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setDone(false);
    setServerError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);

    const invalid = Object.keys(errors);
    if (invalid.length > 0) {
      document.getElementById(invalid[0])?.focus();
      return;
    }

    try {
      setIsSubmitting(true);
      setServerError("");
      await changeMyPassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setValues(EMPTY);
      setTouched({});
      setSubmitted(false);
      setDone(true);
    } catch (err) {
      setServerError(getErrorMessage(err, "Could not change your password. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="profile-card">
      <div className="profile-body">
        <h2>Change password</h2>

        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert-error" role="alert">
              {serverError}
            </div>
          )}

          <PasswordInput
            id="currentPassword"
            name="currentPassword"
            label="Current password"
            value={values.currentPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={getError("currentPassword")}
            autoComplete="current-password"
          />
          <PasswordInput
            id="newPassword"
            name="newPassword"
            label="New password"
            value={values.newPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={getError("newPassword")}
          />
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm new password"
            value={values.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={getError("confirmPassword")}
          />

          <button type="submit" className="submit-btn" disabled={isSubmitting}>
            {isSubmitting ? "Updating..." : "Update password"}
          </button>

          <p className="profile-saved" role="status">
            {done ? "Password updated." : ""}
          </p>
        </form>
      </div>
    </section>
  );
}
