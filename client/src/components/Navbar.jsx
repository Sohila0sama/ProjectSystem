import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getCart } from "../api/cart";
import { getReceivedRequests } from "../api/requests";
import { CATEGORIES } from "../utils/listingOptions";
import Logo from "./Logo";
import { CartIcon, SearchIcon, UserIcon } from "./icons";
import "./Navbar.css";

export default function Navbar() {
  const { isAuthenticated, isModerator, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = params.get("q") ?? "";
  const activeCategory = params.get("category");

  // number on the cart icon (refreshes when something is added or removed)
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    const load = () =>
      getCart()
        .then(({ items }) => {
          if (!cancelled) setCartCount(items.length);
        })
        .catch(() => {});
    load();
    window.addEventListener("cart:changed", load);
    return () => {
      cancelled = true;
      window.removeEventListener("cart:changed", load);
    };
  }, [isAuthenticated]);
  const shownCount = isAuthenticated ? cartCount : 0;

  // number of received requests still waiting for an answer
  const [pendingCount, setPendingCount] = useState(0);
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    const load = () =>
      getReceivedRequests()
        .then((requests) => {
          if (!cancelled) setPendingCount(requests.filter((r) => r.status === "pending").length);
        })
        .catch(() => {});
    load();
    window.addEventListener("requests:changed", load);
    return () => {
      cancelled = true;
      window.removeEventListener("requests:changed", load);
    };
  }, [isAuthenticated]);
  const shownPending = isAuthenticated ? pendingCount : 0;

  const handleSearch = (event) => {
    event.preventDefault();
    const term = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(term ? `/?q=${encodeURIComponent(term)}#listings` : "/#listings");
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <header className="site-top">
        <div className="site-top__inner">
          <Link to="/" className="site-top__logo" aria-label="Pickify, back to the start">
            <Logo />
          </Link>

          {/* key={query}: the box shows the current search after back / reset */}
          <form className="site-search" role="search" onSubmit={handleSearch} key={query}>
            <input type="search" name="q" defaultValue={query} placeholder="Search for books, laptops, supplies…" aria-label="Search listings" />
            <button type="submit" aria-label="Search">
              <SearchIcon size={20} />
            </button>
          </form>

          <div className="site-top__account">
            {!isAuthenticated && (
              <>
                <NavLink to="/login" className="site-top__link">Login</NavLink>
                <NavLink to="/register" className="site-top__link">Register</NavLink>
              </>
            )}
            <Link to="/create-item" className="btn btn--primary btn--small">Sell an item</Link>
          </div>
        </div>
      </header>

      <nav className="site-bar" aria-label="Main">
        <div className="site-bar__inner">
          <ul className="site-bar__categories">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link
                  to={`/?category=${encodeURIComponent(category)}#listings`}
                  className={activeCategory === category ? "is-active" : ""}
                >
                  {category}
                </Link>
              </li>
            ))}
          </ul>

          <div className="site-bar__icons">
            {isModerator && (
              <NavLink to="/admin" className="site-bar__admin">Admin</NavLink>
            )}
            {isAuthenticated && (
              <NavLink to="/requests" className="site-bar__admin">
                Requests{shownPending > 0 ? ` (${shownPending})` : ''}
              </NavLink>
            )}
            <NavLink to="/profile" className="site-bar__icon" aria-label="Profile">
              <UserIcon size={22} />
            </NavLink>
            <NavLink to="/cart" className="site-bar__icon" aria-label={`Cart, ${shownCount} items`}>
              <CartIcon size={22} />
              {shownCount > 0 && <span className="site-bar__badge">{shownCount}</span>}
            </NavLink>
            {isAuthenticated && (
              <button type="button" className="site-bar__logout" onClick={handleLogout}>
                Logout
              </button>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
