import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { sameId } from "../api/adapters";
import { getListing } from "../api/listings";
import ItemActions from "../components/ItemActions";
import ReviewsList from "../components/ReviewsList";
import { formatPrice } from "../utils/listingOptions";
import { formatDate, timeAgo } from "../utils/formatDate";
import { useDocumentTitle } from "../utils/useDocumentTitle";
import "../components/ui.css";
import "./ItemDetails.css";

/** One listing: photos, price, seller, actions and reviews. Route: /items/:id */
export default function ItemDetails() {
  const { id } = useParams();
  const { hash } = useLocation();
  const { user, isAuthenticated } = useAuth();

  // The answer is stored together with the id it belongs to (same idea as Items.jsx).
  const [state, setState] = useState({ id: null, listing: null, error: "" });
  const loading = state.id !== id;
  useDocumentTitle(state.listing?.title ?? "Listing");

  const [activeImage, setActiveImage] = useState(0);
  const [summary, setSummary] = useState(null); // fresh rating after a new review

  useEffect(() => {
    let cancelled = false;
    getListing(id)
      .then((listing) => {
        if (cancelled) return;
        setState({ id, listing, error: "" });
        setActiveImage(0);
        setSummary(null);
      })
      .catch((error) => {
        if (!cancelled) setState({ id, listing: null, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // /items/:id#reviews (e.g. a link from the requests page) jumps to the reviews
  // once the page has content. React Router does not scroll to hashes by itself.
  useEffect(() => {
    if (!loading && state.listing && window.location.hash === "#reviews") {
      document.getElementById("reviews")?.scrollIntoView();
    }
  }, [loading, state.listing]);

  if (loading) return <p className="page-status" role="status">Loading listing…</p>;

  if (state.error || !state.listing) {
    return (
      <div className="details-missing">
        <p className="notice notice--error" role="alert">{state.error || "Listing not found."}</p>
        <Link to="/" className="btn">Back to browse</Link>
      </div>
    );
  }

  const listing = state.listing;
  const isOwner = isAuthenticated && sameId(listing.sellerId, user.id);
  const ratingAvg = summary?.ratingAvg ?? listing.ratingAvg;
  const ratingCount = summary?.ratingCount ?? listing.ratingCount;
  const seller = listing.seller;

  return (
    <article className="details">
      <Link to="/" className="details__back">← Back to browse</Link>

      <div className="details__layout">
        <div className="details__gallery">
          <div className="details__photo">
            {listing.images[activeImage] ? (
              <img src={listing.images[activeImage]} alt={listing.title} />
            ) : (
              <span aria-hidden="true">{listing.category.charAt(0) || "?"}</span>
            )}
            {listing.status !== "available" && (
              <em className={`details__badge details__badge--${listing.status}`}>{listing.status}</em>
            )}
          </div>

          {listing.images.length > 1 && (
            <ul className="details__thumbs">
              {listing.images.map((src, index) => (
                <li key={src}>
                  <button
                    type="button"
                    className={index === activeImage ? "is-active" : ""}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show photo ${index + 1}`}
                  >
                    <img src={src} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="details__info">
          <h1>{listing.title}</h1>
          <p className="details__price">{formatPrice(listing.price)}</p>

          <p className="details__meta">
            <span>{listing.category}</span>
            <span>{listing.condition}</span>
            {ratingCount > 0 && (
              <span className="details__rating">
                ★ {ratingAvg.toFixed(1)} ({ratingCount})
              </span>
            )}
          </p>

          {listing.description && <p className="details__description">{listing.description}</p>}

          <p className="details__posted" title={formatDate(listing.createdAt)}>
            Posted {timeAgo(listing.createdAt)}
          </p>

          {seller && (
            <div className="details__seller">
              {seller.avatar ? (
                <img src={seller.avatar} alt="" />
              ) : (
                <span aria-hidden="true">{seller.name.charAt(0).toUpperCase() || "?"}</span>
              )}
              <div>
                
         <strong>
       <Link to={`/users/${seller.id}`} className="public-seller-link">{seller.name}</Link>
       </strong>

                {seller.faculty && <p>{seller.faculty}</p>}
              </div>
            </div>
          )}

          <ItemActions listing={listing} />
        </div>
      </div>

      <ReviewsList listingId={listing.id} isOwner={isOwner} onSummary={setSummary} />
    </article>
  );
}
