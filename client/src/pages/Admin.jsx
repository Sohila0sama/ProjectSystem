import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/api";
import { getAdminListings, getAdminStats, getAdminUsers } from "../api/admin";
import { deleteListing } from "../api/listings";
import { formatPrice } from "../utils/listingOptions";
import { formatDate } from "../utils/formatDate";
import { useDocumentTitle } from "../utils/useDocumentTitle";
import { useRemote } from "../utils/useRemote";
import "../components/ui.css";
import "../components/forms.css";
import "./Admin.css";

const LISTING_STATUSES = ["available", "reserved", "sold"];
const ROLES = ["student", "moderator"];

/** Moderator dashboard. Route: /admin  (protected: only role "moderator") */
export default function Admin() {
  useDocumentTitle("Moderator dashboard");
  // bumped after a delete so the numbers at the top are refreshed too
  const [statsVersion, setStatsVersion] = useState(0);

  return (
    <div className="admin">
      <h1>Moderator dashboard</h1>
      <StatsSection version={statsVersion} />
      <ListingsSection onChanged={() => setStatsVersion((n) => n + 1)} />
      <UsersSection />
    </div>
  );
}

// ---------- small shared pieces ----------

function Status({ loading, error, empty, emptyText, children }) {
  if (loading) return <p className="page-status" role="status">Loading…</p>;
  if (error) return <p className="notice notice--error" role="alert">{error}</p>;
  if (empty) return <p className="page-status">{emptyText}</p>;
  return children;
}

function Pager({ page, pages, total, onPage }) {
  return (
    <div className="admin__pager">
      <span>{total} total</span>
      <div>
        <button type="button" className="btn btn--small" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <span aria-live="polite">Page {page} of {pages}</span>
        <button type="button" className="btn btn--small" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

/** Search box + one select. Applies on submit so we don't call the server on every key. */
function Filters({ label, options, onApply, selectLabel }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onApply({ q: String(form.get("q") ?? "").trim(), filter: String(form.get("filter") ?? "") });
  };
  return (
    <form className="admin__filters" onSubmit={handleSubmit} role="search">
      <input type="search" name="q" placeholder={label} aria-label={label} />
      <select name="filter" aria-label={selectLabel} defaultValue="">
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      <button type="submit" className="btn btn--small">Search</button>
    </form>
  );
}

// ---------- statistics ----------

function StatCard({ label, value, breakdown }) {
  return (
    <div className="admin__card">
      <p className="admin__card-label">{label}</p>
      <p className="admin__card-value">{value}</p>
      {breakdown?.length > 0 && (
        <ul className="admin__card-list">
          {breakdown.map(({ key, count }) => (
            <li key={key}><span>{key}</span><strong>{count}</strong></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatsSection({ version }) {
  const { data, error, loading } = useRemote(() => getAdminStats(), `stats:${version}`);
  return (
    <section aria-labelledby="admin-stats">
      <h2 id="admin-stats">Overview</h2>
      <Status loading={loading} error={error}>
        {data && (
          <div className="admin__cards">
            <StatCard label="Users" value={data.usersTotal} breakdown={data.usersByRole} />
            <StatCard label="Listings" value={data.listingsTotal} breakdown={data.listingsByStatus} />
            <StatCard label="Purchase requests" value={data.requestsTotal} breakdown={data.requestsByStatus} />
            <StatCard label="Reviews" value={data.reviewsTotal} />
          </div>
        )}
      </Status>
    </section>
  );
}

// ---------- listings ----------

function ListingsSection({ onChanged }) {
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  const params = { q: filters.q, status: filters.status, page, limit: 10 };
  const { data, error, loading } = useRemote(
    () => getAdminListings(params),
    `listings:${JSON.stringify(params)}:${version}`
  );

  const handleDelete = async (id) => {
    setBusyId(id);
    setActionError("");
    try {
      await deleteListing(id);
      setConfirmId(null);
      setVersion((n) => n + 1);
      onChanged();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="admin-listings">
      <h2 id="admin-listings">Listings</h2>
      <Filters
        label="Search by title"
        selectLabel="Filter by status"
        options={LISTING_STATUSES}
        onApply={({ q, filter }) => {
          setFilters({ q, status: filter });
          setPage(1);
        }}
      />
      {actionError && <p className="notice notice--error" role="alert">{actionError}</p>}

      <Status loading={loading} error={error} empty={data?.listings.length === 0} emptyText="No listings match your search.">
        {data && (
          <>
            <div className="admin__table-wrap">
              <table className="admin__table">
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Seller</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Posted</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.listings.map((listing) => (
                    <tr key={listing.id}>
                      <td data-label="Listing">
                        <Link to={`/items/${listing.id}`} className="admin__listing">
                          {listing.image ? (
                            <img src={listing.image} alt="" />
                          ) : (
                            <span aria-hidden="true">{listing.category.charAt(0) || "?"}</span>
                          )}
                          {listing.title}
                        </Link>
                      </td>
                      <td data-label="Seller">
                        {listing.seller?.name ?? "Unknown"}
                        {listing.seller?.email && <small>{listing.seller.email}</small>}
                      </td>
                      <td data-label="Price">{formatPrice(listing.price)}</td>
                      <td data-label="Status">
                        <span className={`admin__badge admin__badge--${listing.status}`}>{listing.status}</span>
                      </td>
                      <td data-label="Posted">{formatDate(listing.createdAt)}</td>
                      <td data-label="">
                        {confirmId === listing.id ? (
                          <span className="admin__confirm">
                            Delete this listing?
                            <button
                              type="button"
                              className="btn btn--danger btn--small"
                              disabled={busyId === listing.id}
                              onClick={() => handleDelete(listing.id)}
                            >
                              {busyId === listing.id ? "Deleting…" : "Yes, delete"}
                            </button>
                            <button type="button" className="btn btn--small" onClick={() => setConfirmId(null)}>
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--danger btn--small"
                            onClick={() => setConfirmId(listing.id)}
                            aria-label={`Delete ${listing.title}`}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Status>
    </section>
  );
}

// ---------- users ----------

function UsersSection() {
  const [filters, setFilters] = useState({ q: "", role: "" });
  const [page, setPage] = useState(1);

  const params = { q: filters.q, role: filters.role, page, limit: 10 };
  const { data, error, loading } = useRemote(() => getAdminUsers(params), `users:${JSON.stringify(params)}`);

  return (
    <section aria-labelledby="admin-users">
      <h2 id="admin-users">Users</h2>
      <Filters
        label="Search by name or email"
        selectLabel="Filter by role"
        options={ROLES}
        onApply={({ q, filter }) => {
          setFilters({ q, role: filter });
          setPage(1);
        }}
      />

      <Status loading={loading} error={error} empty={data?.users.length === 0} emptyText="No users match your search.">
        {data && (
          <>
            <div className="admin__table-wrap">
              <table className="admin__table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Faculty</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((user) => (
                    <tr key={user.id}>
                      <td data-label="Name">
                        <span className="admin__user">
                          {user.avatar ? (
                            <img src={user.avatar} alt="" />
                          ) : (
                            <span aria-hidden="true">{user.name.charAt(0).toUpperCase() || "?"}</span>
                          )}
                          {user.name}
                        </span>
                      </td>
                      <td data-label="Email">{user.email}</td>
                      <td data-label="Role">
                        <span className={`admin__badge admin__badge--${user.role}`}>{user.role}</span>
                      </td>
                      <td data-label="Faculty">{user.faculty || "—"}</td>
                      <td data-label="Joined">{formatDate(user.createdAt) || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Status>
    </section>
  );
}
