import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import { getErrorMessage } from "../api/api";
import { getListings } from "../api/listings";
import { CATEGORIES, CONDITIONS, SORT_OPTIONS } from "../utils/listingOptions";
import "./Items.css";

const PAGE_SIZE = 12;
const FILTER_KEYS = ["q", "category", "condition", "sort", "minPrice", "maxPrice"];

/**
 * Browse + search listings.
 * Everything the visitor chose lives in the URL (?q=lamp&category=Electronics&page=2),
 * so refresh, back button and shared links all keep the same results.
 */
export default function Items() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();

  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? ""]));
  const hasFilters = FILTER_KEYS.some((key) => filters[key] !== "");

  // The answer is stored together with the query it belongs to. While the stored
  // key differs from the current one, a request is still running ("loading").
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const loading = state.key !== queryKey;

  useEffect(() => {
    let cancelled = false;
    const params = { ...Object.fromEntries(new URLSearchParams(queryKey)), limit: PAGE_SIZE };

    getListings(params)
      .then((data) => {
        if (!cancelled) setState({ key: queryKey, data, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ key: queryKey, data: null, error: getErrorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [queryKey]);

  const applyFilters = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      const value = String(form.get(key) ?? "").trim();
      if (value && !(key === "sort" && value === "newest")) next.set(key, value);
    });
    setSearchParams(next); // a new search always starts on page 1
  };

  // Selects apply immediately, no need to press "Search".
  const submitOnChange = (event) => event.currentTarget.form?.requestSubmit();

  const goToPage = (page) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) next.delete("page");
    else next.set("page", String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const data = state.key === queryKey ? state.data : null;
  const { listings = [], page = 1, pages = 1, total = 0 } = data ?? {};

  return (
    <div className="items-page">
      <header className="items-header">
        <h1>Browse listings</h1>
        <p>Find textbooks, electronics and supplies from students on campus.</p>
      </header>

      {/* key={queryKey}: the form refreshes itself when the URL changes (back button, reset) */}
      <form className="items-filters" key={queryKey} onSubmit={applyFilters} role="search">
        <input
          className="items-filters__search"
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="Search by title or description"
          aria-label="Search listings"
        />

        <select name="category" defaultValue={filters.category} onChange={submitOnChange} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>

        <select name="condition" defaultValue={filters.condition} onChange={submitOnChange} aria-label="Condition">
          <option value="">Any condition</option>
          {CONDITIONS.map((condition) => (
            <option key={condition} value={condition}>{condition}</option>
          ))}
        </select>

        <select name="sort" defaultValue={filters.sort || "newest"} onChange={submitOnChange} aria-label="Sort by">
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        <input
          className="items-filters__price"
          type="number"
          min="0"
          name="minPrice"
          defaultValue={filters.minPrice}
          placeholder="Min EGP"
          aria-label="Minimum price"
        />
        <input
          className="items-filters__price"
          type="number"
          min="0"
          name="maxPrice"
          defaultValue={filters.maxPrice}
          placeholder="Max EGP"
          aria-label="Maximum price"
        />

        <button type="submit" className="items-btn items-btn--primary">Search</button>
        {hasFilters && (
          <button type="button" className="items-btn" onClick={() => setSearchParams({})}>
            Reset
          </button>
        )}
      </form>

      {state.error && !loading && (
        <div className="items-error" role="alert">{state.error}</div>
      )}

      {loading && (
        <p className="items-status" role="status">Loading listings…</p>
      )}

      {!loading && !state.error && (
        <>
          <p className="items-status" role="status">
            {total === 0 ? "No listings found." : `${total} listing${total === 1 ? "" : "s"} found`}
          </p>

          {total === 0 && hasFilters && (
            <p className="items-empty">Try a different word, or reset the filters.</p>
          )}

          {listings.length > 0 && (
            <div className="items-grid">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="items-pagination" aria-label="Pagination">
              <button type="button" className="items-btn" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                ← Previous
              </button>
              <span>Page {page} of {pages}</span>
              <button type="button" className="items-btn" disabled={page >= pages} onClick={() => goToPage(page + 1)}>
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
