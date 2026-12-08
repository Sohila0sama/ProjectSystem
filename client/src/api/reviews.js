// Reviews requests.
//   GET  /listings/:id/reviews
//   POST /listings/:id/reviews   body { rating (1-5), comment }  (needs login)

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { normalizeReview, normalizeReviewsResponse } from "./listingAdapters";

/** returns { reviews, ratingAvg, ratingCount } */
export async function getReviews(listingId) {
  const data = USE_MOCK
    ? await (await getMockApi()).getReviews(listingId)
    : (await api.get(`/listings/${listingId}/reviews`)).data;
  return normalizeReviewsResponse(data);
}

/** returns the new review */
export async function createReview(listingId, { rating, comment }) {
  const payload = { rating: Number(rating), comment };
  const data = USE_MOCK
    ? await (await getMockApi()).createReview(listingId, payload)
    : (await api.post(`/listings/${listingId}/reviews`, payload)).data;
  return normalizeReview(data?.review ?? data);
}
