import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { getReceivedRequests, getSentRequests, updateRequestStatus } from "../api/requests";
import { formatPrice } from "../utils/listingOptions";
import { whatsappLink } from "../utils/contact";
import { formatDate } from "../utils/formatDate";
import "../components/ui.css";
import "./Requests.css";

const TABS = [
  { id: "sent", label: "Sent" },
  { id: "received", label: "Received" },
];

/** Buyer and seller views of purchase requests. Route: /requests (needs login). */
export default function Requests() {
  const location = useLocation();
  const navigate = useNavigate();

  // "3 sent, 1 skipped" coming from the Cart (kept in a variable, then cleared from history)
  const [flash] = useState(() => location.state?.flash ?? null);
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const [tab, setTab] = useState("sent");
  const [data, setData] = useState({ loaded: false, sent: [], received: [], error: "" });
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const [sent, received] = await Promise.all([getSentRequests(), getReceivedRequests()]);
      setData({ loaded: true, sent, received, error: "" });
    } catch (error) {
      setData({ loaded: true, sent: [], received: [], error: getErrorMessage(error) });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (request, status, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(request.id);
    setActionError("");
    try {
      await updateRequestStatus(request.id, status);
      await load(); // other requests may have changed too (e.g. auto-rejected)
      window.dispatchEvent(new Event("requests:changed"));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyId("");
    }
  };

  const { loaded, error } = data;
  const list = data[tab];
  const pendingReceived = data.received.filter((r) => r.status === "pending").length;

  return (
    <div className="requests">
      <h1>Requests</h1>

      {flash && (
        <div className="notice notice--success" role="status">
          {flash.sent} request{flash.sent === 1 ? "" : "s"} sent.
          {flash.skipped.length > 0 && (
            <>
              {" "}Skipped {flash.skipped.length}:
              <ul>
                {flash.skipped.map((s, index) => (
                  <li key={index}>
                    <strong>{s.title}</strong>: {s.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="requests__tabs" role="tablist">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "is-active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
            {id === "received" && pendingReceived > 0 && <span className="requests__dot">{pendingReceived}</span>}
          </button>
        ))}
      </div>

      {!loaded && <p className="page-status" role="status">Loading requests…</p>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {actionError && <p className="notice notice--error" role="alert">{actionError}</p>}

      {loaded && !error && list.length === 0 && (
        <p className="page-status">
          {tab === "sent" ? "You haven't sent any requests yet." : "Nobody has requested your items yet."}
        </p>
      )}

      <ul className="requests__list">
        {list.map((request) => {
          const { listing, status } = request;
          const other = request.isBuyer ? request.seller : request.buyer;
          const revealed = status === "accepted" || status === "completed";
          const whatsapp = revealed
            ? whatsappLink(other?.phone, `Hi! About "${listing?.title ?? "your item"}" on Pickify.`)
            : null;
          const busy = busyId === request.id;

          return (
            <li key={request.id} className="request-card">
              <div className="request-card__photo">
                {listing?.image ? <img src={listing.image} alt="" loading="lazy" /> : <span aria-hidden="true">?</span>}
              </div>

              <div className="request-card__info">
                <div className="request-card__top">
                  {listing ? (
                    <Link to={`/items/${listing.id}`} className="request-card__title">{listing.title}</Link>
                  ) : (
                    <span className="request-card__title">Listing removed</span>
                  )}
                  <span className={`status-badge status-badge--${status}`}>{status}</span>
                </div>

                {listing && <p className="request-card__price">{formatPrice(listing.price)}</p>}

                <p className="request-card__meta">
                  {request.isBuyer ? "Seller" : "Buyer"}:{" "}
                  {other?.id ? (
                    <Link to={`/users/${other.id}`} className="public-seller-link">{other.name}</Link>
                  ) : (
                    "Unknown"
                  )}
                  {" · "}
                  {formatDate(request.createdAt)}
                </p>

                {request.message && <p className="request-card__message">“{request.message}”</p>}

                {revealed && other?.phone && (
                  <p className="request-card__phone">
                    Phone: <strong>{other.phone}</strong>
                  </p>
                )}

                <div className="request-card__actions">
                  {tab === "received" && status === "pending" && (
                    <>
                      <button
                        type="button"
                        className="btn btn--small btn--primary"
                        disabled={busy}
                        onClick={() => changeStatus(request, "accepted")}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn--small btn--danger"
                        disabled={busy}
                        onClick={() => changeStatus(request, "rejected")}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {tab === "received" && status === "accepted" && (
                    <button
                      type="button"
                      className="btn btn--small btn--primary"
                      disabled={busy}
                      onClick={() =>
                        changeStatus(request, "completed", "Mark this sale as completed? The item will be marked as sold.")
                      }
                    >
                      Mark as completed
                    </button>
                  )}

                  {tab === "sent" && (status === "pending" || status === "accepted") && (
                    <button
                      type="button"
                      className="btn btn--small btn--danger"
                      disabled={busy}
                      onClick={() => changeStatus(request, "cancelled", "Cancel this request?")}
                    >
                      Cancel
                    </button>
                  )}

                  {whatsapp && (
                    <a className="btn btn--small" href={whatsapp} target="_blank" rel="noreferrer">
                      WhatsApp
                    </a>
                  )}

                  {tab === "sent" && status === "completed" && listing && (
                    <Link to={`/items/${listing.id}#reviews`} className="btn btn--small">
                      Write a review
                    </Link>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
