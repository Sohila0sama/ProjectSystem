import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { getCart, removeFromCart } from "../api/cart";
import { formatPrice } from "../utils/listingOptions";
import { whatsappLink } from "../utils/contact";
import { timeAgo } from "../utils/formatDate";
import "../components/ui.css";
import "./Cart.css";
import { useDocumentTitle } from "../utils/useDocumentTitle";

/** The listings the student saved. Route: /cart (needs login). */
export default function Cart() {
  useDocumentTitle("Cart");
  const [state, setState] = useState({ loaded: false, items: [], error: "" });
  const [removing, setRemoving] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCart()
      .then(({ items }) => {
        if (!cancelled) setState({ loaded: true, items, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ loaded: true, items: [], error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemove = async (listingId) => {
    setRemoving(listingId);
    setActionError("");
    try {
      await removeFromCart(listingId);
      window.dispatchEvent(new Event("cart:changed"));
      setState((current) => ({
        ...current,
        items: current.items.filter((item) => item.listing.id !== listingId),
      }));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setRemoving("");
    }
  };

  const { loaded, items, error } = state;
  const total = items.reduce((sum, item) => sum + item.listing.price * item.quantity, 0);

  return (
    <div className="cart">
      <header>
        <h1>Your cart</h1>
        <p className="page-status">Contact each seller to agree on a pickup spot on campus.</p>
      </header>

      {!loaded && <p className="page-status" role="status">Loading your cart…</p>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {actionError && <p className="notice notice--error" role="alert">{actionError}</p>}

      {loaded && !error && items.length === 0 && (
        <div className="cart__empty">
          <p>Your cart is empty.</p>
          <Link to="/" className="btn btn--primary">Browse listings</Link>
        </div>
      )}

      {items.length > 0 && (
        <>
          <ul className="cart__list">
            {items.map(({ listing, addedAt }) => {
              const whatsapp = whatsappLink(
                listing.seller?.phone,
                `Hi! Is "${listing.title}" still available on Pickify?`
              );
              return (
                <li key={listing.id} className="cart__item">
                  <Link to={`/items/${listing.id}`} className="cart__photo">
                    {listing.image ? (
                      <img src={listing.image} alt="" loading="lazy" />
                    ) : (
                      <span aria-hidden="true">{listing.category.charAt(0) || "?"}</span>
                    )}
                  </Link>

                  <div className="cart__info">
                    <Link to={`/items/${listing.id}`} className="cart__title">{listing.title}</Link>
                    <p className="cart__price">{formatPrice(listing.price)}</p>
                    <p className="cart__meta">
                      {listing.seller?.name ? `Seller: ${listing.seller.name}` : "Seller unknown"}
                      {listing.status !== "available" && ` · ${listing.status}`}
                      {addedAt && ` · added ${timeAgo(addedAt)}`}
                    </p>
                  </div>

                  <div className="cart__actions">
                    {whatsapp && (
                      <a className="btn btn--small" href={whatsapp} target="_blank" rel="noreferrer">
                        Contact seller
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn--small btn--danger"
                      onClick={() => handleRemove(listing.id)}
                      disabled={removing === listing.id}
                    >
                      {removing === listing.id ? "Removing…" : "Remove"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="cart__total">
            Total ({items.length} item{items.length === 1 ? "" : "s"}): <strong>{formatPrice(total)}</strong>
          </p>
        </>
      )}
    </div>
  );
}
