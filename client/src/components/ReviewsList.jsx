import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { sameId } from "../api/adapters";
import { createReview, getReviews } from "../api/reviews";
import { timeAgo, formatDate } from "../utils/formatDate";
import "./ui.css";
import "./ReviewsList.css";

const Stars = ({ value }) => (
  <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
    {"★".repeat(value)}
    <span className="stars--off">{"★".repeat(5 - value)}</span>
  </span>
);

/**
 * Reviews of one listing + the form to add yours.
 * `isOwner`   : the seller can't review their own listing.
 * `onSummary` : called with { ratingAvg, ratingCount } after every load, so the page
 *               header can show the up-to-date rating.
 */
export default function ReviewsList({ listingId, isOwner = false, onSummary }) {
  const { user, isAuthenticated } = useAuth();

  const [refresh, setRefresh] = useState(0);
  const key = `${listingId}:${refresh}`;
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const loading = state.key !== key;

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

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

  const reviews = state.key === key ? (state.data?.reviews ?? []) : [];
  const alreadyReviewed = isAuthenticated && reviews.some((r) => sameId(r.reviewerId, user.id));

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
      setRefresh((n) => n + 1);
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>

      {isOwner && <p className="page-status">You can't review your own listing.</p>}

      {!isAuthenticated && (
        <p className="page-status">
          <Link to="/login" className="reviews__link">Log in</Link> to leave a review.
        </p>
      )}

      {isAuthenticated && !isOwner && alreadyReviewed && (
        <p className="page-status">You already reviewed this listing. Thank you!</p>
      )}

      {isAuthenticated && !isOwner && !alreadyReviewed && !loading && (
        <form className="reviews__form" onSubmit={handleSubmit}>
          <div role="radiogroup" aria-label="Your rating" className="reviews__rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                className={`reviews__star ${n <= rating ? "reviews__star--on" : ""}`}
                onClick={() => setRating(n)}
              >
                ★
              </button>
            ))}
          </div>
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
      {loading && <p className="page-status" role="status">Loading reviews…</p>}

      {!loading && !state.error && reviews.length === 0 && (
        <p className="page-status">No reviews yet. Be the first to review this listing.</p>
      )}

      {reviews.length > 0 && (
        <ul className="reviews__list">
          {reviews.map((review) => (
            <li key={review.id} className="reviews__item">
              <div className="reviews__head">
                <strong>{review.reviewer?.name ?? "Student"}</strong>
                <Stars value={review.rating} />
                <time dateTime={review.createdAt ?? undefined} title={formatDate(review.createdAt)}>
                  {timeAgo(review.createdAt)}
                </time>
              </div>
              {review.comment && <p>{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
