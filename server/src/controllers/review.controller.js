import mongoose from "mongoose";
import Listing from "../../models/Listing.js";
import Review from "../../models/Review.js";
import ApiError from "../utils/ApiError.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";

export const getReviews = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const reviews = await Review.find({ listing: req.params.id })
    .populate("user", "name avatar")
    .sort({ createdAt: -1 });
  res.json(reviews);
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

  const [stats] = await Review.aggregate([
    { $match: { listing: listing._id } },
    { $group: { _id: "$listing", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  listing.ratingAvg = Math.round(stats.avg * 10) / 10;
  listing.ratingCount = stats.count;
  await listing.save();

  res.status(201).json(review);
};

export const checkEligibility = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, "Listing not found.");

  if (listing.seller.toString() === req.user.id)
    return res.json({ canReview: false, reason: "own_listing" });

  const completed = await PurchaseRequest.findOne({
    listing: listing._id,
    buyer: req.user._id,
    status: "completed",
  });
  if (!completed)
    return res.json({ canReview: false, reason: "no_completed_request" });

  const already = await Review.findOne({ listing: listing._id, user: req.user._id });
  if (already)
    return res.json({ canReview: false, reason: "already_reviewed" });

  res.json({ canReview: true, reason: null });
};