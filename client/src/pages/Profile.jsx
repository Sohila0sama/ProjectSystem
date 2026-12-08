import { useEffect, useMemo, useState } from "react";
import TextField from "../components/TextField";
import MyListings from "../components/MyListings";
import ChangePasswordForm from "../components/ChangePasswordForm";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { updateMyProfile } from "../api/profile";
import { uploadImage, validateImageFile, ALLOWED_IMAGE_TYPES } from "../api/upload";
import { validateProfileForm } from "../utils/validation";
import "../components/forms.css";
import "./Profile.css";
import { useDocumentTitle } from "../utils/useDocumentTitle";

const FIELDS = ["name", "phone", "faculty", "bio"];
const BIO_MAX = 300;

const pickFields = (source) =>
  Object.fromEntries(FIELDS.map((field) => [field, source?.[field] ?? ""]));

export default function Profile() {
  useDocumentTitle("My profile");
  // This page sits behind <ProtectedRoute>, so `user` is always filled in.
  const { user, updateUser } = useAuth();

  // What the server currently has for this user.
  const savedValues = pickFields(user);

  const [values, setValues] = useState(savedValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [serverError, setServerError] = useState("");

  // A newly picked photo: the File (to upload on save) and a local preview URL.
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarError, setAvatarError] = useState("");

  const errors = useMemo(() => {
    const result = validateProfileForm(values);
    if (values.bio.length > BIO_MAX) result.bio = `Bio must be ${BIO_MAX} characters or fewer.`;
    return result;
  }, [values]);
  const getError = (field) => (touched[field] || submitted ? errors[field] : "");

  const isDirty =
    avatarFile !== null || FIELDS.some((field) => values[field] !== savedValues[field]);

  const initials =
    values.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?";

  const shownAvatar = avatarPreview ?? user?.avatar ?? null;

  // Free the old preview image from memory when it changes or the page closes.
  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setJustSaved(false);
    setServerError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleAvatar = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the user pick the same file again later
    if (!file) return;

    const problem = validateImageFile(file);
    if (problem) {
      setAvatarError(problem);
      return;
    }
    setAvatarError("");
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setJustSaved(false);
    setServerError("");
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

      const changes = {
        name: values.name.trim(),
        phone: values.phone.trim(),
        faculty: values.faculty.trim(),
        bio: values.bio.trim(),
      };
      // 1) upload the new photo (if any) and keep the URL the server gives us
      if (avatarFile) changes.avatar = await uploadImage(avatarFile);
      // 2) save the profile
      const updated = await updateMyProfile(changes);

      updateUser(updated);
      setValues(pickFields(updated));
      setAvatarFile(null);
      setAvatarPreview(null);
      setJustSaved(true);
    } catch (err) {
      setServerError(getErrorMessage(err, "Could not save your profile. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="profile-page">
      <section className="profile-card">
        <div className="profile-banner" />

        <label className="profile-avatar" title="Change photo">
          {shownAvatar ? <img src={shownAvatar} alt="Your avatar" /> : <span>{initials}</span>}
          <em>Edit</em>
          <input type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} onChange={handleAvatar} hidden />
        </label>
        {avatarError && (
          <p className="error-msg profile-avatar-error" role="alert">
            {avatarError}
          </p>
        )}

        <div className="profile-body">
          <h1>{values.name.trim() || "Your profile"}</h1>
          {user?.email && <p className="profile-email">{user.email}</p>}

          <form onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className="alert-error" role="alert">
                {serverError}
              </div>
            )}

            <TextField
              id="name"
              name="name"
              label="Full name"
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              error={getError("name")}
              placeholder="e.g. Ahmed Mohamed"
              autoComplete="name"
            />

            <div className="profile-row">
              <TextField
                id="phone"
                name="phone"
                type="tel"
                label="Phone"
                value={values.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                error={getError("phone")}
                placeholder="01012345678"
                autoComplete="tel"
              />

              <TextField
                id="faculty"
                name="faculty"
                label="Faculty"
                value={values.faculty}
                onChange={handleChange}
                onBlur={handleBlur}
                error={getError("faculty")}
                placeholder="e.g. Computer Science"
              />
            </div>


            <div className={`field ${getError("bio") ? "field--invalid" : ""}`}>
              <label htmlFor="bio">Bio</label>
              <div className="input-wrap">
                <textarea
                  id="bio"
                  name="bio"
                  rows={3}
                  className="profile-bio"
                  value={values.bio}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Tell other students a bit about yourself"
                  maxLength={BIO_MAX + 50}
                />
              </div>
              <p className="profile-bio-count">{values.bio.length}/{BIO_MAX}</p>
              {getError("bio") && (
                <p className="error-msg" role="alert">{getError("bio")}</p>
              )}
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={!isDirty || isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save changes"}
            </button>

            <p className="profile-saved" role="status">
              {justSaved ? "Profile updated." : ""}
            </p>
          </form>
        </div>
      </section>

      <ChangePasswordForm />

      <MyListings />
    </div>
  );
}
