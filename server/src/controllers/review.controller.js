import mongoose from "mongoose";
import Listing from "../../models/Listing.js";
import Review from "../../models/Review.js";
import ApiError from "../utils/ApiError.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";

const shapeReview = (review) => {
  const obj = review.toObject ? review.toObject() : review;
  const u = obj.user;
  if (u && typeof u === "object") {
    const profile = u.profile && typeof u.profile === "object" ? u.profile : null;
    obj.user = {
      _id: u._id || u.id,
      name: u.name ?? "",
      avatar: profile?.avatar ?? u.avatar ?? "",
    };
  }
  return obj;
};

// Recalculates ratingAvg / ratingCount on the listing from its reviews.
const refreshRating = async (listing) => {
  const [stats] = await Review.aggregate([
    { $match: { listing: listing._id } },
    { $group: { _id: "$listing", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  listing.ratingAvg = stats ? Math.round(stats.avg * 10) / 10 : 0;
  listing.ratingCount = stats ? stats.count : 0;
  await listing.save();
};

export const getReviews = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const reviews = await Review.find({ listing: req.params.id })
    .populate({ path: "user", select: "name", populate: { path: "profile", select: "avatar" } })
    .sort({ createdAt: -1 });
  res.json(reviews.map(shapeReview));
};

export const createReview = async (req, res) => {
  const { rating, comment } = req.body ?? {};
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5)
    throw new ApiError(400, "Rating must be an integer from 1 to 5.");

  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, "Listing not found.");
  if (listing.seller.toString() === req.user.id)
    throw new ApiError(400, "You can't review your own listing.");

  const completed = await PurchaseRequest.findOne({
    listing: listing._id,
    buyer: req.user._id,
    status: "completed",
  });
  if (!completed)
    throw new ApiError(403, "You can only review items you bought (completed requests).");

  let review;
  try {
    review = await Review.create({
      listing: listing._id,
      user: req.user._id,
      request: completed._id,
      rating: r,
      comment,
    });
  } catch (err) {
    if (err.code === 11000)
      throw new ApiError(400, "You already reviewed this listing.");
    throw err;
  }

  await refreshRating(listing);

  res.status(201).json(review);
};

// GET /api/listings/:id/reviews/eligibility
export const getReviewEligibility = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const listing = await Listing.findById(req.params.id).select("seller");
  if (!listing) throw new ApiError(404, "Listing not found.");

  const userId = String(req.user._id || req.user.id);
  if (String(listing.seller) === userId) {
    return res.json({ canReview: false, reason: "own-listing" });
  }

  const completed = await PurchaseRequest.findOne({
    listing: listing._id,
    buyer: userId,
    status: "completed",
  }).select("_id");
  if (!completed) {
    return res.json({ canReview: false, reason: "not-completed" });
  }

  const existing = await Review.findOne({ listing: listing._id, user: userId }).select("_id");
  if (existing) {
    return res.json({ canReview: false, reason: "already-reviewed" });
  }

  return res.json({ canReview: true, reason: null });
};

// DELETE /api/listings/:id/reviews/:reviewId  (the author or a moderator)
// PUT /api/listings/:id/reviews/:reviewId  (the author only)
export const updateReview = async (req, res) => {
  const { id, reviewId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId))
    throw new ApiError(400, "Invalid id.");

  const { rating, comment } = req.body ?? {};
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5)
    throw new ApiError(400, "Rating must be an integer from 1 to 5.");

  const review = await Review.findOne({ _id: reviewId, listing: id });
  if (!review) throw new ApiError(404, "Review not found.");
  if (review.user.toString() !== req.user.id)
    throw new ApiError(403, "Only the author can edit this review.");

  review.rating = r;
  if (comment !== undefined) review.comment = comment;
  await review.save();

  const listing = await Listing.findById(id);
  if (listing) await refreshRating(listing);

  await review.populate({
    path: "user",
    select: "name",
    populate: { path: "profile", select: "avatar" },
  });
  res.json(shapeReview(review));
};
export const deleteReview = async (req, res) => {
  const { id, reviewId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId))
    throw new ApiError(400, "Invalid id.");

  const review = await Review.findOne({ _id: reviewId, listing: id });
  if (!review) throw new ApiError(404, "Review not found.");

  const isAuthor = review.user.toString() === req.user.id;
  if (!isAuthor && req.user.role !== "moderator")
    throw new ApiError(403, "Not allowed to delete this review.");

  await review.deleteOne();

  const listing = await Listing.findById(id);
  if (listing) await refreshRating(listing);

  res.json({ message: "Review deleted" });
};
