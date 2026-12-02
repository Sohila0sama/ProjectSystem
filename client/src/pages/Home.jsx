import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import ListingCard from "../components/ListingCard";
import { getListings } from "../api/listings";
import { CATEGORIES } from "../utils/listingOptions";
import "../components/ui.css";
import "./Home.css";

/** Landing page: search box, category shortcuts and the newest listings. */
export default function Home() {
  const navigate = useNavigate();
  const [latest, setLatest] = useState([]);

  useEffect(() => {
    let cancelled = false;
    getListings({ limit: 4, sort: "newest" })
      .then(({ listings }) => {
        if (!cancelled) setLatest(listings);
      })
      .catch(() => {
        /* the page works without the "latest" row */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(q ? `/items?q=${encodeURIComponent(q)}` : "/items");
  };

  return (
    <div className="home">
      <section className="home__hero">
        <img src={logo} alt="Pickify" />
        <h1>Welcome to Pickify</h1>
        <p>The student-only campus marketplace.</p>

        <form className="home__search" onSubmit={handleSearch} role="search">
          <input type="search" name="q" placeholder="Search textbooks, calculators, lamps…" aria-label="Search listings" />
          <button type="submit" className="btn btn--primary">Search</button>
        </form>

        <ul className="home__categories">
          {CATEGORIES.map((category) => (
            <li key={category}>
              <Link to={`/items?category=${encodeURIComponent(category)}`}>{category}</Link>
            </li>
          ))}
        </ul>
      </section>

      {latest.length > 0 && (
        <section className="home__latest" aria-labelledby="latest-title">
          <div className="home__latest-head">
            <h2 id="latest-title">Just listed</h2>
            <Link to="/items" className="btn btn--small">See all</Link>
          </div>
          <div className="home__grid">
            {latest.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
