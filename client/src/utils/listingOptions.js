// Values the backend accepts (see server/models/Listing.js).
// Keep these in sync with the Mongoose enums.

export const CATEGORIES = ["Textbooks", "Electronics", "Stationery", "Supplies"];
export const CONDITIONS = ["New", "Like New", "Good", "Fair"];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export function formatPrice(price) {
  return "EGP " + Number(price ?? 0).toLocaleString("en-US");
}
