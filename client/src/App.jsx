import PublicProfile from "./pages/PublicProfile";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home";
import ItemDetails from "./pages/ItemDetails";
import Cart from "./pages/Cart";
import CreateItem from "./pages/CreateItem";
import Admin from "./pages/Admin";
import Requests from "./pages/Requests";
// Old /items links (and ?q=...&category=... filters) now live on the home page.
function ItemsRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/${search}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/items" element={<ItemsRedirect />} />
        <Route path="/items/:id" element={<ItemDetails />} />
<Route path="/users/:id" element={<PublicProfile />} />
        {/* Pages that need a logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/create-item" element={<CreateItem />} />
          <Route path="/items/:id/edit" element={<CreateItem />} />
        </Route>

        {/* Moderators only: anyone else is sent back to the home page */}
        <Route element={<ProtectedRoute roles={["moderator"]} />}>
          <Route path="/admin" element={<Admin />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}