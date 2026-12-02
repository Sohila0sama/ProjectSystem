import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { CATEGORIES } from "../utils/listingOptions";
import Logo from "./Logo";
import "./Footer.css";

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__about">
          <Logo />
          <p>The student-only marketplace: sell what you don&rsquo;t need and find what you do, right on campus.</p>
        </div>

        <nav aria-label="Categories">
          <h3>Categories</h3>
          <ul>
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link to={`/?category=${encodeURIComponent(category)}#listings`}>{category}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <h3>Your account</h3>
          <ul>
            <li><Link to="/create-item">Sell an item</Link></li>
            <li><Link to="/cart">My cart</Link></li>
            <li><Link to="/profile">My profile</Link></li>
            {!isAuthenticated && <li><Link to="/login">Login</Link></li>}
            {!isAuthenticated && <li><Link to="/register">Register</Link></li>}
          </ul>
        </nav>
      </div>

      <p className="footer__copy">© {new Date().getFullYear()} Pickify — Campus Marketplace</p>
    </footer>
  );
}
