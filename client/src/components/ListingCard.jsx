import { Link } from "react-router-dom";
import { formatPrice } from "../utils/listingOptions";
import "./ListingCard.css";

/** One listing in a grid. `listing` is a clean object from api/listings.js. */
export default function ListingCard({ listing }) {
  const { id, title, price, category, condition, status, image, ratingAvg, ratingCount } = listing;

  return (
    <Link to={`/items/${id}`} className="listing-card">
      <div className="listing-card__media">
        {image ? (
          <img src={image} alt={title} loading="lazy" />
        ) : (
          <span className="listing-card__placeholder" aria-hidden="true">
            {category.charAt(0) || "?"}
          </span>
        )}
        {status !== "available" && (
          <em className={`listing-card__badge listing-card__badge--${status}`}>{status}</em>
        )}
      </div>

      <div className="listing-card__body">
        <h3 className="listing-card__title">{title}</h3>
        <p className="listing-card__price">{formatPrice(price)}</p>
        <p className="listing-card__meta">
          <span>{category}</span>
          <span>{condition}</span>
        </p>
        {ratingCount > 0 && (
          <p className="listing-card__rating">
            ★ {ratingAvg.toFixed(1)} <span>({ratingCount})</span>
          </p>
        )}
      </div>
    </Link>
  );
}
