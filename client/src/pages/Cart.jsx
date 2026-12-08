import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { getCart, removeFromCart } from "../api/cart";
import { createRequests } from "../api/requests";
import { formatPrice } from "../utils/listingOptions";
import { whatsappLink } from "../utils/contact";
import { timeAgo } from "../utils/formatDate";
import "../components/ui.css";
import "./Cart.css";
import { useDocumentTitle } from "../utils/useDocumentTitle";

const MESSAGE_MAX = 300;

/** The listings the student saved. Route: /cart (needs login). */
export default function Cart() {
  useDocumentTitle("Cart");
  const [state, setState] = useState({ loaded: false, items: [], error: "" });
  const [removing, setRemoving] = useState("");
  const [actionError, setActionError] = useState("");

  // checkout
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [skippedNotes, setSkippedNotes] = useState([]);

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
  const total = items.reduce((sum, item) => sum + item.listing.price, 0);

  // "listing id" -> "title", so a skipped item can be shown by name
  const titleOf = (listingId) =>
    items.find((item) => item.listing.id === String(listingId))?.listing.title ?? "An item";

  const handleCheckout = async () => {
    setSending(true);
    setCheckoutError("");
    setSkippedNotes([]);
    try {
      const { requests, skipped } = await createRequests({
        listingIds: items.map((item) => item.listing.id),
        message: message.trim(),
      });
      const skippedWithTitles = skipped.map((s) => ({ title: titleOf(s.listingId), reason: s.reason }));

      setState((current) => ({ ...current, items: [] })); // empty the cart on screen
      window.dispatchEvent(new Event("cart:changed"));
      window.dispatchEvent(new Event("requests:changed"));
      // The Requests page shows "N sent, M skipped" from this state.
      navigate("/requests", { state: { flash: { sent: requests.length, skipped: skippedWithTitles } } });
    } catch (err) {
      // Nothing was created: the server (400) still tells us why for each item.
      const skipped = err?.response?.data?.skipped;
      if (Array.isArray(skipped) && skipped.length > 0) {
        setSkippedNotes(skipped.map((s) => ({ title: titleOf(s.listingId), reason: s.reason })));
      }
      setCheckoutError(getErrorMessage(err, "Could not send your requests. Please try again."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cart">
      <header>
        <h1>Your cart</h1>
        <p className="page-status">
          Send a purchase request to the sellers. Once a seller accepts, you get their phone number to agree on a
          pickup spot on campus.
        </p>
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
                      {listing.sellerId ? (
                        <>
                          Seller:{" "}
                          <Link to={`/users/${listing.sellerId}`} className="public-seller-link">
                            {listing.seller?.name ?? "View profile"}
                          </Link>
                        </>
                      ) : (
                        "Seller unknown"
                      )}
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

          <section className="cart__checkout" aria-label="Send purchase requests">
            <label htmlFor="cart-message">Message to the sellers (optional)</label>
            <textarea
              id="cart-message"
              rows={3}
              maxLength={MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. I can meet at the main gate after 2 pm."
            />
            <p className="cart__count">{message.length}/{MESSAGE_MAX}</p>

            {checkoutError && <p className="notice notice--error" role="alert">{checkoutError}</p>}
            {skippedNotes.length > 0 && (
              <ul className="cart__skipped">
                {skippedNotes.map((note, index) => (
                  <li key={index}>
                    <strong>{note.title}</strong>: {note.reason}
                  </li>
                ))}
              </ul>
            )}

            <button type="button" className="btn btn--primary" onClick={handleCheckout} disabled={sending}>
              {sending ? "Sending…" : "Send purchase requests"}
            </button>
          </section>
        </>
      )}
    </div>
  );
}
