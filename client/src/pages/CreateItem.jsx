import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { sameId } from "../api/adapters";
import { createListing, getListing, updateListing } from "../api/listings";
import { ALLOWED_IMAGE_TYPES, uploadImage, validateImageFile } from "../api/upload";
import { CATEGORIES, CONDITIONS } from "../utils/listingOptions";
import "../components/forms.css";
import "../components/ui.css";
import "./CreateItem.css";
import { useDocumentTitle } from "../utils/useDocumentTitle";

const EMPTY = { title: "", description: "", price: "", category: "", condition: "Good", status: "available" };

const STATUSES = [
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
];

function validate(values) {
  const errors = {};
  const title = values.title.trim();
  if (title.length < 3) errors.title = "Title must be at least 3 characters.";
  else if (title.length > 100) errors.title = "Title must be 100 characters or fewer.";

  if (values.description.length > 1000) errors.description = "Description must be 1000 characters or fewer.";

  const price = Number(values.price);
  if (values.price === "" || !Number.isFinite(price) || price < 0) errors.price = "Enter a price of 0 or more.";

  if (!CATEGORIES.includes(values.category)) errors.category = "Choose a category.";
  if (!CONDITIONS.includes(values.condition)) errors.condition = "Choose a condition.";
  return errors;
}

/**
 * One form for two jobs:
 *   /create-item        -> new listing
 *   /items/:id/edit     -> edit your listing (fields start filled in)
 */
export default function CreateItem() {
  useDocumentTitle("Sell an item");
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const userId = user?.id;
  const userRole = user?.role;
  const navigate = useNavigate();

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [preview, setPreview] = useState(null);
  const [savedImage, setSavedImage] = useState(null); // photo the listing already has (edit mode)

  // Edit mode: remember which id was loaded (same pattern as ItemDetails).
  const [loaded, setLoaded] = useState({ id: null, error: "" });
  const loading = isEdit && loaded.id !== id;

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    getListing(id)
      .then((listing) => {
        if (cancelled) return;
        const allowed = sameId(listing.sellerId, userId) || userRole === "moderator";
        if (!allowed) {
          setLoaded({ id, error: "You can only edit your own listings." });
          return;
        }
        setValues({
          title: listing.title,
          description: listing.description,
          price: String(listing.price),
          category: listing.category,
          condition: listing.condition || "Good",
          status: listing.status || "available",
        });
        setSavedImage(listing.image);
        setLoaded({ id, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setLoaded({ id, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, userId, userRole]);

  // Free the temporary preview URL when it changes or the page closes.
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const setField = (name) => (event) => {
    setValues((current) => ({ ...current, [name]: event.target.value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleFile = (event) => {
    const chosen = event.target.files?.[0] ?? null;
    if (!chosen) return;
    const problem = validateImageFile(chosen);
    setFileError(problem);
    if (problem) {
      setFile(null);
      setPreview(null);
      event.target.value = "";
      return;
    }
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      const body = {
        title: values.title.trim(),
        description: values.description.trim(),
        price: Number(values.price),
        category: values.category,
        condition: values.condition,
      };
      if (isEdit) body.status = values.status;
      // Only send `image` when a new photo was chosen, so editing keeps the old one.
      if (file) body.image = await uploadImage(file);

      const saved = isEdit ? await updateListing(id, body) : await createListing(body);
      navigate(`/items/${saved?.id ?? id}`);
    } catch (error) {
      setSubmitError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  if (loading) return <p className="page-status" role="status">Loading listing…</p>;

  if (isEdit && loaded.error) {
    return (
      <div className="listing-form-missing">
        <p className="notice notice--error" role="alert">{loaded.error}</p>
        <Link to="/" className="btn">Back to browse</Link>
      </div>
    );
  }

  const shownImage = preview ?? savedImage;

  return (
    <div className="listing-form-page">
      <form className="listing-form" onSubmit={handleSubmit} noValidate>
        <h1>{isEdit ? "Edit listing" : "Sell an item"}</h1>

        {submitError && <p className="alert-error" role="alert">{submitError}</p>}

        <Field id="title" label="Title" error={errors.title}>
          <input id="title" value={values.title} onChange={setField("title")} maxLength={100} placeholder="e.g. Calculus textbook, 8th edition" />
        </Field>

        <Field id="description" label="Description (optional)" error={errors.description}>
          <textarea id="description" rows={4} value={values.description} onChange={setField("description")} maxLength={1000} placeholder="Condition details, edition, where you can meet…" />
        </Field>

        <div className="listing-form__row">
          <Field id="price" label="Price (EGP)" error={errors.price}>
            <input id="price" type="number" min="0" step="1" inputMode="numeric" value={values.price} onChange={setField("price")} />
          </Field>

          <Field id="category" label="Category" error={errors.category}>
            <select id="category" value={values.category} onChange={setField("category")}>
              <option value="">Choose…</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>

          <Field id="condition" label="Condition" error={errors.condition}>
            <select id="condition" value={values.condition} onChange={setField("condition")}>
              {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        {isEdit && (
          <Field id="status" label="Availability">
            <select id="status" value={values.status} onChange={setField("status")}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        )}

        <Field id="photo" label="Photo (JPG, PNG or WEBP, up to 5MB)" error={fileError}>
          <input id="photo" type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} onChange={handleFile} />
        </Field>

        {shownImage && (
          <img className="listing-form__preview" src={shownImage} alt="Selected listing photo" />
        )}

        <div className="listing-form__buttons">
          <button type="submit" className="submit-btn" disabled={submitting}>
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Publish listing"}
          </button>
          <Link to={isEdit ? `/items/${id}` : "/"} className="btn">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className={`field listing-field ${error ? "field--invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p className="error-msg" role="alert">{error}</p>}
    </div>
  );
}
