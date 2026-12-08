import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ListingCard from "./ListingCard";
import { getErrorMessage } from "../api/api";
import { getMyListings } from "../api/listings";
import "./ui.css";
import "./MyListings.css";

/** The listings the logged-in student published. Shown under the profile card. */
export default function MyListings() {
  const [state, setState] = useState({ loaded: false, listings: [], error: "" });

  useEffect(() => {
    let cancelled = false;
    getMyListings()
      .then((listings) => {
        if (!cancelled) setState({ loaded: true, listings, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ loaded: true, listings: [], error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { loaded, listings, error } = state;

  return (
    <section className="my-listings" aria-labelledby="my-listings-title">
      <div className="my-listings__head">
        <h2 id="my-listings-title">
          My listings{loaded && !error ? ` (${listings.length})` : ""}
        </h2>
        <Link to="/create-item" className="btn btn--primary btn--small">Sell an item</Link>
      </div>

      {!loaded && <p className="page-status" role="status">Loading your listings…</p>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}

      {loaded && !error && listings.length === 0 && (
        <p className="page-status">You haven't published anything yet.</p>
      )}

      {listings.length > 0 && (
        <div className="my-listings__grid">
          {listings.map((listing) => (
            <div key={listing.id} className="my-listings__item">
              <ListingCard listing={listing} />
              <Link to={`/items/${listing.id}/edit`} className="btn btn--small">Edit</Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
