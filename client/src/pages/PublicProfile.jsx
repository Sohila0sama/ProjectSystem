import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { getPublicProfile } from "../api/profile";
import { getListings } from "../api/listings";
import ListingCard from "../components/ListingCard";
import { formatDate } from "../utils/formatDate";
import "../components/ui.css";
import "./PublicProfile.css";

/** A seller's public page: photo, name, faculty, bio, rating and their available listings. Route: /users/:id */
export default function PublicProfile() {
  const { id } = useParams();

  // The answer is stored together with the id it belongs to, so changing
  // /users/1 -> /users/2 shows "Loading" instead of the old person.
  const [state, setState] = useState({ id: null, profile: null, listings: [], error: "" });
  const loading = state.id !== id;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getPublicProfile(id),
      // Only what the seller still has for sale.
      getListings({ seller: id, status: "available", limit: 50 }),
    ])
      .then(([profile, { listings }]) => {
        if (!cancelled) setState({ id, profile, listings, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ id, profile: null, listings: [], error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="page-status" role="status">Loading profile…</p>;

  if (state.error || !state.profile) {
    return (
      <div className="public-profile__missing">
        <p className="notice notice--error" role="alert">{state.error || "User not found."}</p>
        <Link to="/" className="btn">Back to browse</Link>
      </div>
    );
  }

  const { profile, listings } = state;
  const initials = profile.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="public-profile">
      <section className="public-profile__card">
        <div className="public-profile__banner" />

        <div className="public-profile__avatar">
          {profile.avatar ? <img src={profile.avatar} alt="" /> : <span aria-hidden="true">{initials}</span>}
        </div>

        <div className="public-profile__body">
          <h1>{profile.name}</h1>
          {profile.faculty && <p className="public-profile__faculty">{profile.faculty}</p>}
          {profile.bio && <p className="public-profile__bio">{profile.bio}</p>}

          <ul className="public-profile__stats">
            <li>
              <strong>{profile.ratingAvg > 0 ? `★ ${profile.ratingAvg.toFixed(1)}` : "—"}</strong>
              <span>{profile.ratingAvg > 0 ? "Rating" : "No ratings yet"}</span>
            </li>
            <li>
              <strong>{profile.listingsCount}</strong>
              <span>Listings</span>
            </li>
            {profile.memberSince && (
              <li>
                <strong>{formatDate(profile.memberSince)}</strong>
                <span>Joined</span>
              </li>
            )}
          </ul>
        </div>
      </section>

      <section aria-labelledby="public-profile-listings">
        <h2 id="public-profile-listings">Available items</h2>
        {listings.length === 0 ? (
          <p className="page-status">{profile.name} has nothing for sale right now.</p>
        ) : (
          <ul className="public-profile__grid">
            {listings.map((listing) => (
              <li key={listing.id}>
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
