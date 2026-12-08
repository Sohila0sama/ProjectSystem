import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/api";
import { sameId } from "../api/adapters";
import { addToCart } from "../api/cart";
import { deleteListing } from "../api/listings";
import { getMyRequestForListing } from "../api/requests";
import { whatsappLink } from "../utils/contact";
import "./ui.css";
import "./ItemActions.css";

/**
 * The buttons under a listing, depending on who is looking:
 *   visitor           -> "Log in to buy"
 *   another student   -> Add to cart + Contact seller
 *                        (or "Request sent" + link to /requests if they already asked for it)
 *   owner / moderator -> Edit + Delete
 * The server checks permissions again, this only decides what to show.
 */
export default function ItemActions({ listing }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });

  const isOwner = isAuthenticated && sameId(listing.sellerId, user.id);
  const canModify = isOwner || user?.role === "moderator";
  const sold = listing.status === "sold";
  const reserved = listing.status === "reserved";
  const unavailable = sold || reserved;
  const whatsapp = whatsappLink(listing.seller?.phone, `Hi! Is "${listing.title}" still available on Pickify?`);

  // The buyer's latest request for this listing (null if none).
  const [myRequest, setMyRequest] = useState(null);
  const shouldCheckRequest = isAuthenticated && !isOwner;
  useEffect(() => {
    if (!shouldCheckRequest) return undefined;
    let cancelled = false;
    getMyRequestForListing(listing.id)
      .then((request) => {
        if (!cancelled) setMyRequest(request);
      })
      .catch(() => {
        /* no request info: just show the normal buttons */
      });
    return () => {
      cancelled = true;
    };
  }, [shouldCheckRequest, listing.id]);

  // Only pending / accepted requests are "active"; rejected or cancelled ones allow a new request.
  const activeRequest =
    shouldCheckRequest && myRequest && ["pending", "accepted"].includes(myRequest.status) ? myRequest : null;

  const handleAddToCart = async () => {
    setBusy("cart");
    setNotice({ type: "", text: "" });
    try {
      await addToCart(listing.id);
      window.dispatchEvent(new Event("cart:changed"));
      setNotice({ type: "success", text: "Added to your cart." });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this listing? This can't be undone.")) return;
    setBusy("delete");
    setNotice({ type: "", text: "" });
    try {
      await deleteListing(listing.id);
      navigate("/", { replace: true });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
      setBusy("");
    }
  };

  return (
    <div className="item-actions">
      <div className="item-actions__row">
        {!isAuthenticated && (
          <Link to="/login" state={{ from: location }} className="btn btn--primary">
            Log in to buy
          </Link>
        )}

        {isAuthenticated && !isOwner && activeRequest && (
          <p className="notice notice--success">
            {activeRequest.status === "accepted" ? "Request accepted" : "Request sent"}.{" "}
            <Link to="/requests" className="item-actions__link">View in Requests</Link>
          </p>
        )}

        {isAuthenticated && !isOwner && !activeRequest && (
          <>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleAddToCart}
              disabled={unavailable || busy === "cart"}
            >
              {sold ? "Sold" : reserved ? "Reserved" : busy === "cart" ? "Adding…" : "Add to cart"}
            </button>
            {whatsapp ? (
              <a
                className={`btn${unavailable ? " is-disabled" : ""}`}
                href={unavailable ? undefined : whatsapp}
                aria-disabled={unavailable || undefined}
                target="_blank"
                rel="noreferrer"
              >
                Contact seller
              </a>
            ) : (
              <span className="page-status">The seller hasn't added a phone number.</span>
            )}
          </>
        )}

        {canModify && (
          <>
            <Link to={`/items/${listing.id}/edit`} className="btn">
              Edit listing
            </Link>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={busy === "delete"}>
              {busy === "delete" ? "Deleting…" : "Delete listing"}
            </button>
          </>
        )}
      </div>

      {notice.text && (
        <p className={`notice notice--${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
          {notice.type === "success" && (
            <>
              {" "}
              <Link to="/cart" className="item-actions__link">View cart</Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
