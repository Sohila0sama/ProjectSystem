// Purchase requests (all need a logged-in user).
//   POST  /requests                    body { listingIds, message } -> { requests, skipped }
//   GET   /requests/sent               -> [request]
//   GET   /requests/received           -> [request]
//   GET   /requests/listing/:id/mine   -> request | null
//   PATCH /requests/:id/status         body { status }

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { normalizeRequest, normalizeRequestsList, normalizeCheckoutResponse } from "./requestAdapters";

/** returns { requests: [request], skipped: [{ listingId, reason }] } */
export async function createRequests({ listingIds, message = "" }) {
  const payload = { listingIds, message };
  const data = USE_MOCK
    ? await (await getMockApi()).createRequests(payload)
    : (await api.post("/requests", payload)).data;
  return normalizeCheckoutResponse(data);
}

export async function getSentRequests() {
  const data = USE_MOCK ? await (await getMockApi()).getSentRequests() : (await api.get("/requests/sent")).data;
  return normalizeRequestsList(data);
}

export async function getReceivedRequests() {
  const data = USE_MOCK
    ? await (await getMockApi()).getReceivedRequests()
    : (await api.get("/requests/received")).data;
  return normalizeRequestsList(data);
}

/** status: "accepted" | "rejected" | "completed" | "cancelled" */
export async function updateRequestStatus(id, status) {
  if (USE_MOCK) {
    await (await getMockApi()).updateRequestStatus(id, status);
    return;
  }
  await api.patch(`/requests/${id}/status`, { status });
}

/** The current user's latest request for this listing, or null. */
export async function getMyRequestForListing(listingId) {
  const data = USE_MOCK
    ? await (await getMockApi()).getMyRequestForListing(listingId)
    : (await api.get(`/requests/listing/${listingId}/mine`)).data;
  return normalizeRequest(data);
}
