import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import logo from "../assets/logo.png";
import "./Navbar.css";

export default function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo">
          <img src={logo} alt="Pickify logo" />
          <span>Pickify</span>
        </Link>

        <nav className="navbar__links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/items">Browse</NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/create-item">Sell</NavLink>
              <NavLink to="/cart">Cart</NavLink>
              <NavLink to="/profile">Profile</NavLink>
              <button type="button" className="navbar__logout" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
