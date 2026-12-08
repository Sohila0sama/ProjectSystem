// Listings requests. Every function returns clean objects (see listingAdapters.js)
// and throws on failure. Show the reason with getErrorMessage(err) from api.js.

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import {
  normalizeListingResponse,
  normalizeListingsResponse,
} from "./listingAdapters";

const MOCK_LIMITATION =
  "This action needs the real server. Set VITE_USE_MOCK=false in client/.env and restart `npm run dev`.";

/** Drops empty values so we never send ?q=&category= to the server. */
const withoutEmpty = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  );

/** Only the fields the server accepts (see ALLOWED in listing.controller.js). */
function listingBody(values) {
  const body = {
    title: values.title,
    description: values.description,
    price: values.price,
    category: values.category,
    condition: values.condition,
    image: values.image ?? values.images?.[0],
    status: values.status,
  };
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}

/**
 * GET /listings
 * params: { q, category, condition, status, minPrice, maxPrice, sort, page, limit }
 * sort: "newest" | "price_asc" | "price_desc"
 * returns { listings, page, pages, total }
 */
export async function getListings(params = {}) {
  const query = withoutEmpty(params);

  if (USE_MOCK) {
    // The fake server returns everything, so search/filter/sort/paginate here.
    // (Its demo categories are different from the real ones, e.g. "Books".)
    const { listings } = normalizeListingsResponse(await (await getMockApi()).getListings());
    const q = String(query.q ?? "").toLowerCase();
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
    const filtered = listings
      .filter((l) => !q || (l.title + " " + l.description).toLowerCase().includes(q))
      .filter((l) => !query.category || same(l.category, query.category))
      .filter((l) => !query.condition || same(l.condition, query.condition))
      .filter((l) => !query.minPrice || l.price >= Number(query.minPrice))
      .filter((l) => !query.maxPrice || l.price <= Number(query.maxPrice))
       .filter((l) => !query.seller || String(l.sellerId) === String(query.seller))
      .filter((l) => !query.status || l.status === query.status);
    if (query.sort === "price_asc") filtered.sort((a, b) => a.price - b.price);
    else if (query.sort === "price_desc") filtered.sort((a, b) => b.price - a.price);
    else filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const limit = Number(query.limit) || 12;
    const page = Math.max(Number(query.page) || 1, 1);
    return {
      listings: filtered.slice((page - 1) * limit, page * limit),
      page,
      pages: Math.max(Math.ceil(filtered.length / limit), 1),
      total: filtered.length,
    };
  }

  const { data } = await api.get("/listings", { params: query });
  return normalizeListingsResponse(data);
}

/** GET /listings/:id -> one listing (with `seller` filled in) */
export async function getListing(id) {
  const data = USE_MOCK ? await (await getMockApi()).getListing(id) : (await api.get(`/listings/${id}`)).data;
  return normalizeListingResponse(data);
}

/** GET /listings/mine (needs login) -> [listing] */
export async function getMyListings() {
  if (USE_MOCK) throw new Error(MOCK_LIMITATION);
  const { data } = await api.get("/listings/mine");
  return normalizeListingsResponse(data).listings;
}

/** POST /listings (needs login). values: { title, description, price, category, condition, image } */
export async function createListing(values) {
  if (USE_MOCK) throw new Error(MOCK_LIMITATION);
  const { data } = await api.post("/listings", listingBody(values));
  return normalizeListingResponse(data);
}

/** PUT /listings/:id (owner or moderator) */
export async function updateListing(id, values) {
  if (USE_MOCK) throw new Error(MOCK_LIMITATION);
  const { data } = await api.put(`/listings/${id}`, listingBody(values));
  return normalizeListingResponse(data);
}

/** DELETE /listings/:id (owner or moderator) */
export async function deleteListing(id) {
  if (USE_MOCK) {
    await (await getMockApi()).deleteListing(id);
    return;
  }
  await api.delete(`/listings/${id}`);
}
