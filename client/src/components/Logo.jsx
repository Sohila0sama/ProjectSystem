import "./Logo.css";

/** Pickify mark (a price tag with a "P") + wordmark. `tagline` adds the small line under the name. */
export default function Logo({ tagline = true }) {
  return (
    <span className="logo">
      <svg className="logo__mark" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
        <path
          d="M14 9h14l9 9v19a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M28 9v6a3 3 0 0 0 3 3h6" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path
          d="M19 33V20h6.5a4.2 4.2 0 0 1 0 8.4H19"
          stroke="var(--text)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="logo__text">
        <span className="logo__name">PICKIFY</span>
        {tagline && <span className="logo__tagline">Campus Marketplace</span>}
      </span>
    </span>
  );
}
