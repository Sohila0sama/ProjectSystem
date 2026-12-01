// Turns the server's listing / cart / review JSON into clean objects.
// Pages only ever see `id` (never `_id`) and full image URLs.
// The real server and the mock server answer in slightly different shapes
// (bare object vs { listing }, `image` vs `images`, `user` vs `reviewer`),
// so everything is handled here and nowhere else.

import { assetUrl } from "./config";
import { getId, normalizeUser } from "./adapters";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// ---------- listings ----------

export function normalizeListing(raw) {
  if (!isObject(raw)) return null;

  const rawImages = Array.isArray(raw.images) ? raw.images : [raw.image];
  const images = rawImages.map((src) => assetUrl(src)).filter(Boolean);

  return {
    id: getId(raw),
    title: raw.title ?? "",
    description: raw.description ?? "",
    price: Number(raw.price ?? 0),
    category: raw.category ?? "",
    condition: raw.condition ?? "",
    status: raw.status ?? "available",
    image: images[0] ?? null,
    images,
    sellerId: getId(raw.seller),
    // On the list endpoint `seller` is only an id; on GET /listings/:id it is populated.
    seller: isObject(raw.seller) ? normalizeUser(raw.seller) : null,
    ratingAvg: Number(raw.ratingAvg ?? 0),
    ratingCount: Number(raw.ratingCount ?? 0),
    createdAt: raw.createdAt ?? null,
  };
}

/** GET /listings -> { listings, page, pages, total } */
export function normalizeListingsResponse(data) {
  const list = Array.isArray(data) ? data : (data?.listings ?? data?.data ?? []);
  const listings = list.map(normalizeListing).filter(Boolean);
  return {
    listings,
    page: Number(data?.page ?? 1),
    pages: Number(data?.pages ?? 1),
    total: Number(data?.total ?? listings.length),
  };
}

/** GET /listings/:id, POST /listings, PUT /listings/:id -> one listing */
export function normalizeListingResponse(data) {
  return normalizeListing(data?.listing ?? data?.data ?? data);
}

// ---------- cart ----------

/** GET /cart (and add/remove) -> { items: [{ listing, quantity, addedAt }] } */
export function normalizeCartResponse(data) {
  const cart = data?.cart ?? data?.data ?? data ?? {};
  const rawItems = Array.isArray(cart.items) ? cart.items : [];
  const items = rawItems
    .map((item) => ({
      listing: normalizeListing(item?.listing),
      quantity: Number(item?.quantity ?? 1),
      addedAt: item?.addedAt ?? null,
    }))
    // A listing that was deleted after being added comes back as null: skip it.
    .filter((item) => item.listing);
  return { items };
}

// ---------- reviews ----------

export function normalizeReview(raw) {
  if (!isObject(raw)) return null;
  const who = raw.user ?? raw.reviewer;
  return {
    id: getId(raw),
    rating: Number(raw.rating ?? 0),
    comment: raw.comment ?? "",
    createdAt: raw.createdAt ?? null,
    reviewerId: getId(who),
    reviewer: isObject(who)
      ? { id: getId(who), name: who.name ?? "Student", avatar: assetUrl(who.avatar) }
      : null,
  };
}

/** GET /listings/:id/reviews -> { reviews, ratingAvg, ratingCount } */
export function normalizeReviewsResponse(data) {
  const list = Array.isArray(data) ? data : (data?.reviews ?? []);
  const reviews = list.map(normalizeReview).filter(Boolean);
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  return {
    reviews,
    ratingAvg: Number(data?.ratingAvg ?? Math.round(average * 10) / 10),
    ratingCount: Number(data?.ratingCount ?? count),
  };
}
