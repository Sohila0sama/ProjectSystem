import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { sameId } from "../api/adapters";
import {
  createReview,
  deleteReview,
  getReviewEligibility,
  getReviews,
  updateReview,
} from "../api/reviews";
import { timeAgo, formatDate } from "../utils/formatDate";
import "./ui.css";
import "./ReviewsList.css";

const Stars = ({ value }) => (
  <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
    {"★".repeat(value)}
    <span className="stars--off">{"★".repeat(5 - value)}</span>
  </span>
);

// Why the form is hidden (the reason comes from GET .../reviews/eligibility).
const REASON_TEXT = {
  "own-listing": "You can't review your own listing.",
  "not-completed": "You can review this item once your purchase is completed.",
  "already-reviewed": "You already reviewed this listing. Thank you!",
};

/** The 5 clickable stars used by the "new review" and the "edit review" forms. */
function StarPicker({ value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="reviews__rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          className={`reviews__star ${n <= value ? "reviews__star--on" : ""}`}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/**
 * Reviews of one listing + the form to add yours.
 * `isOwner`   : the seller can't review their own listing.
 * `onSummary` : called with { ratingAvg, ratingCount } after every load, so the page
 *               header can show the up-to-date rating.
 *
 * Who sees what:
 *   - the form: only when the server says canReview (bought it, not yours, not reviewed yet)
 *   - Edit + Delete: the author of a review
 *   - Delete: moderators, on every review
 */
export default function ReviewsList({ listingId, isOwner = false, onSummary }) {
  const { user, isAuthenticated, isModerator } = useAuth();

  const [refresh, setRefresh] = useState(0);
  const key = `${listingId}:${refresh}`;
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const loading = state.key !== key;

  const [eligibility, setEligibility] = useState(null);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // editing one of my reviews
  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getReviews(listingId)
      .then((data) => {
        if (cancelled) return;
        setState({ key, data, error: "" });
        onSummary?.({ ratingAvg: data.ratingAvg, ratingCount: data.ratingCount });
      })
      .catch((error) => {
        if (!cancelled) setState({ key, data: null, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
    // onSummary is a setter from the parent: not a reason to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingId, key]);

  // Can I review this listing? Asked again after every change (new / deleted review).
  useEffect(() => {
    if (!isAuthenticated || isOwner) return undefined;
    let cancelled = false;
    getReviewEligibility(listingId)
      .then((data) => {
        if (!cancelled) setEligibility(data);
      })
      .catch(() => {
        // If this call fails we simply don't show the form; the reviews list still works.
        if (!cancelled) setEligibility(null);
      });
    return () => {
      cancelled = true;
    };
  }, [listingId, refresh, isAuthenticated, isOwner]);

  const reviews = state.key === key ? (state.data?.reviews ?? []) : [];
  const reload = () => setRefresh((n) => n + 1);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (rating < 1) {
      setFormError("Choose a rating from 1 to 5 stars.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      await createReview(listingId, { rating, comment: comment.trim() });
      setRating(0);
      setComment("");
      reload();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review) => {
    setEditingId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setActionError("");
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (editRating < 1) {
      setActionError("Choose a rating from 1 to 5 stars.");
      return;
    }
    setSaving(true);
    setActionError("");
    try {
      await updateReview(listingId, editingId, { rating: editRating, comment: editComment.trim() });
      setEditingId(null);
      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm("Delete this review?")) return;
    setActionError("");
    try {
      await deleteReview(listingId, review.id);
      if (editingId === review.id) setEditingId(null);
      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>

      {isOwner && <p className="page-status">{REASON_TEXT["own-listing"]}</p>}

      {!isAuthenticated && (
        <p className="page-status">
          <Link to="/login" className="reviews__link">Log in</Link> to leave a review.
        </p>
      )}

      {isAuthenticated && !isOwner && eligibility && !eligibility.canReview && REASON_TEXT[eligibility.reason] && (
        <p className="page-status">{REASON_TEXT[eligibility.reason]}</p>
      )}

      {isAuthenticated && !isOwner && eligibility?.canReview && !loading && (
        <form className="reviews__form" onSubmit={handleSubmit}>
          <StarPicker value={rating} onChange={setRating} label="Your rating" />
          <label htmlFor="review-comment" className="reviews__label">Comment (optional)</label>
          <textarea
            id="review-comment"
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="How was the item and the deal?"
          />
          {formError && <p className="notice notice--error" role="alert">{formError}</p>}
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? "Posting…" : "Post review"}
          </button>
        </form>
      )}

      {state.error && !loading && <p className="notice notice--error" role="alert">{state.error}</p>}
      {actionError && <p className="notice notice--error" role="alert">{actionError}</p>}
      {loading && <p className="page-status" role="status">Loading reviews…</p>}

      {!loading && !state.error && reviews.length === 0 && (
        <p className="page-status">No reviews yet. Be the first to review this listing.</p>
      )}

      {reviews.length > 0 && (
        <ul className="reviews__list">
          {reviews.map((review) => {
            const isMine = isAuthenticated && sameId(review.reviewerId, user.id);
            const isEditing = editingId === review.id;
            return (
              <li key={review.id} className="reviews__item">
                <div className="reviews__head">
                  <strong>{review.reviewer?.name ?? "Student"}</strong>
                  <Stars value={review.rating} />
                  <time dateTime={review.createdAt ?? undefined} title={formatDate(review.createdAt)}>
                    {timeAgo(review.createdAt)}
                  </time>
                </div>

                {isEditing ? (
                  <form className="reviews__edit" onSubmit={handleUpdate}>
                    <StarPicker value={editRating} onChange={setEditRating} label="Your new rating" />
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={editComment}
                      onChange={(event) => setEditComment(event.target.value)}
                      aria-label="Your comment"
                    />
                    <div className="reviews__actions">
                      <button type="submit" className="btn btn--primary btn--small" disabled={saving}>
                        {saving ? "Saving…" : "Save"}
                      </button>
                      <button type="button" className="btn btn--small" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {review.comment && <p>{review.comment}</p>}
                    {(isMine || isModerator) && (
                      <div className="reviews__actions">
                        {isMine && (
                          <button type="button" className="btn btn--small" onClick={() => startEdit(review)}>
                            Edit
                          </button>
                        )}
                        <button type="button" className="btn btn--danger btn--small" onClick={() => handleDelete(review)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
