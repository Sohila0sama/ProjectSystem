// Clean objects for requests and public profiles (same idea as adapters.js:
// pages only see `id`, never `_id`, and full image URLs).

import { assetUrl } from "./config";
import { getId, normalizeUser } from "./adapters";
import { normalizeListing } from "./listingAdapters";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * One purchase request:
 * { id, status, message, createdAt, completedAt, isBuyer, isSeller,
 *   listing: { id, title, price, image, status, ... }, buyer: user, seller: user }
 * The server only fills the OTHER party's `phone`, and only after "accepted".
 */
export function normalizeRequest(raw) {
  if (!isObject(raw)) return null;
  return {
    id: getId(raw),
    status: raw.status ?? "pending",
    message: raw.message ?? "",
    createdAt: raw.createdAt ?? null,
    completedAt: raw.completedAt ?? null,
    isBuyer: Boolean(raw.isBuyer),
    isSeller: Boolean(raw.isSeller),
    listing: normalizeListing(raw.listing),
    buyer: normalizeUser(raw.buyer),
    seller: normalizeUser(raw.seller),
  };
}

/** GET /requests/sent and /requests/received -> [request] (or { requests }). */
export function normalizeRequestsList(data) {
  const list = Array.isArray(data) ? data : (data?.requests ?? data?.data ?? []);
  return list.map(normalizeRequest).filter(Boolean);
}

/** POST /requests -> { requests, skipped: [{ listingId, reason }] } */
export function normalizeCheckoutResponse(data) {
  return {
    requests: normalizeRequestsList(data?.requests ?? []),
    skipped: Array.isArray(data?.skipped)
      ? data.skipped.map((s) => ({ listingId: String(s.listingId ?? ""), reason: s.reason ?? "" }))
      : [],
  };
}

/** GET /profile/:userId */
export function normalizePublicProfile(data) {
  const raw = data?.user ?? data?.data ?? data;
  if (!isObject(raw)) return null;
  return {
    id: getId(raw),
    name: raw.name ?? "",
    faculty: raw.faculty ?? "",
    bio: raw.bio ?? "",
    avatar: assetUrl(raw.avatar),
    memberSince: raw.memberSince ?? raw.createdAt ?? null,
    listingsCount: Number(raw.listingsCount ?? 0),
    ratingAvg: Number(raw.ratingAvg ?? 0),
  };
}
