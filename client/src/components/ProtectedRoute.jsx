import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";

/**
 * Blocks a page for visitors who are not logged in.
 *
 * Use it as a "layout route" in App.jsx to protect several pages at once:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/cart" element={<Cart />} />
 *   </Route>
 *
 * Or around one element:   <ProtectedRoute><Cart /></ProtectedRoute>
 *
 * `roles` (optional): only these roles may enter, e.g. roles={["moderator"]}.
 *
 * A visitor sent to /login comes back to the page they wanted after logging in.
 */
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p role="status" style={{ textAlign: "center", color: "var(--text-muted)" }}>
        Loading…
      </p>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children ?? <Outlet />;
}
