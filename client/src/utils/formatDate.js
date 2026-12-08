// Date helpers for listings and reviews.
//   timeAgo("2026-11-28T10:00:00Z")   -> "4 days ago"
//   formatDate("2026-11-28T10:00:00Z") -> "28 Nov 2026"

const UNITS = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

function toTime(value) {
  if (!value) return NaN;
  return new Date(value).getTime();
}

/** "just now", "5 minutes ago", "3 days ago"... Returns "" for a missing or invalid date. */
export function timeAgo(value, now = Date.now()) {
  const time = toTime(value);
  if (Number.isNaN(time)) return "";

  const seconds = Math.max(0, Math.round((now - time) / 1000));
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      const amount = Math.floor(seconds / size);
      return `${amount} ${unit}${amount === 1 ? "" : "s"} ago`;
    }
  }
  return "just now";
}

/** "28 Nov 2026". Returns "" for a missing or invalid date. */
export function formatDate(value) {
  const time = toTime(value);
  if (Number.isNaN(time)) return "";
  return new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
