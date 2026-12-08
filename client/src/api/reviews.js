// Reviews requests.
//   GET    /listings/:id/reviews
//   POST   /listings/:id/reviews                  body { rating (1-5), comment }  (needs login)
//   GET    /listings/:id/reviews/eligibility      -> { canReview, reason }
//   PUT    /listings/:id/reviews/:reviewId        body { rating, comment }  (author only)
//   DELETE /listings/:id/reviews/:reviewId        (author or moderator)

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

/**
 * Can the logged-in user review this listing?
 * returns { canReview, reason }
 * reason: "own-listing" | "not-completed" | "already-reviewed" | null
 */
export async function getReviewEligibility(listingId) {
  const data = USE_MOCK
    ? await (await getMockApi()).getReviewEligibility(listingId)
    : (await api.get(`/listings/${listingId}/reviews/eligibility`)).data;
  return { canReview: Boolean(data?.canReview), reason: data?.reason ?? null };
}

/** returns the updated review */
export async function updateReview(listingId, reviewId, { rating, comment }) {
  const payload = { rating: Number(rating), comment };
  const data = USE_MOCK
    ? await (await getMockApi()).updateReview(listingId, reviewId, payload)
    : (await api.put(`/listings/${listingId}/reviews/${reviewId}`, payload)).data;
  return normalizeReview(data?.review ?? data);
}

/** the author or a moderator can delete */
export async function deleteReview(listingId, reviewId) {
  if (USE_MOCK) {
    await (await getMockApi()).deleteReview(listingId, reviewId);
    return;
  }
  await api.delete(`/listings/${listingId}/reviews/${reviewId}`);
}
