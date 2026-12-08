import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import "./Layout.css";

export default function Layout() {
  // The home page lays out its own full-width sections.
  const isHome = useLocation().pathname === "/";

  return (
    <div className="layout">
      <Navbar />
      <main className={`layout__main ${isHome ? "layout__main--home" : ""}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
