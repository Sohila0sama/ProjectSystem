// Cart requests (all need a logged-in user).
//   GET    /cart             -> { cart }
//   POST   /cart/add         -> body { listingId }   (note the "/add")
//   DELETE /cart/:listingId

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { normalizeCartResponse } from "./listingAdapters";

/** returns { items: [{ listing, quantity, addedAt }] } */
export async function getCart() {
  const data = USE_MOCK ? await (await getMockApi()).getCart() : (await api.get("/cart")).data;
  return normalizeCartResponse(data);
}

export async function addToCart(listingId) {
  if (USE_MOCK) {
    await (await getMockApi()).addToCart(listingId);
    return;
  }
  await api.post("/cart/add", { listingId });
}

export async function removeFromCart(listingId) {
  if (USE_MOCK) {
    await (await getMockApi()).removeFromCart(listingId);
    return;
  }
  await api.delete(`/cart/${listingId}`);
}
