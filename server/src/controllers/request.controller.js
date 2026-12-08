import mongoose from "mongoose";
import Cart from "../../models/Cart.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";
import Listing from "../../models/Listing.js";
import ApiError from "../utils/ApiError.js";
import { toSellerDto } from "../utils/dto.js";

const isObjectId = (id) => /^[a-f\d]{24}$/i.test(String(id));

const party = (path) => ({
  path,
  select: "name",
  populate: { path: "profile", select: "phone faculty avatar" },
});
const REQUEST_POPULATE = [
  { path: "listing", select: "title price image status" },
  party("buyer"),
  party("seller"),
];

const shapeRequest = (doc, viewerId) => {
  const r = doc.toObject();
  const isBuyer = String(r.buyer?._id) === String(viewerId);
  const isSeller = String(r.seller?._id) === String(viewerId);
  const revealPhone = ["accepted", "completed"].includes(r.status);
  return {
    ...r,
    // only the OTHER party's phone, and only after acceptance
    buyer: toSellerDto(r.buyer, { includePhone: revealPhone && !isBuyer }),
    seller: toSellerDto(r.seller, { includePhone: revealPhone && !isSeller }),
    isBuyer,
    isSeller,
  };
};

// POST /api/requests  { listingIds: [], message }
export const checkout = async (req, res) => {
  const { listingIds, message } = req.body ?? {};
  if (!Array.isArray(listingIds) || listingIds.length === 0)
    throw new ApiError(400, "listingIds must be a non-empty array.");

  const text = String(message ?? "").trim().slice(0, 300);
  const requests = [];
  const skipped = [];

  for (const listingId of new Set(listingIds.map(String))) {
    const skip = (reason) => skipped.push({ listingId, reason });

    if (!isObjectId(listingId)) { skip("Invalid listing id"); continue; }
    const listing = await Listing.findById(listingId);
    if (!listing) { skip("Listing not found"); continue; }
    if (String(listing.seller) === req.user.id) { skip("Your own listing"); continue; }
    if (listing.status !== "available") { skip("Not available"); continue; }
    const active = await PurchaseRequest.exists({
      listing: listing._id,
      buyer: req.user._id,
      status: { $in: ["pending", "accepted"] },
    });
    if (active) { skip("Already requested"); continue; }

    try {
      requests.push(
        await PurchaseRequest.create({
          listing: listing._id,
          buyer: req.user._id,
          seller: listing.seller,
          message: text,
        })
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
      skip("Already requested");
    }
  }

  if (requests.length === 0)
    return res.status(400).json({ message: "No request could be created.", requests, skipped });

  await Cart.updateOne(
    { user: req.user._id },
    { $pull: { items: { listing: { $in: requests.map((r) => r.listing) } } } }
  );

  res.status(201).json({ requests, skipped });
};

export const getSent = async (req, res) => {
  const requests = await PurchaseRequest.find({ buyer: req.user._id })
    .sort("-createdAt")
    .populate(REQUEST_POPULATE);
  res.json(requests.map((r) => shapeRequest(r, req.user._id)));
};

export const getReceived = async (req, res) => {
  const requests = await PurchaseRequest.find({ seller: req.user._id })
    .sort("-createdAt")
    .populate(REQUEST_POPULATE);
  res.json(requests.map((r) => shapeRequest(r, req.user._id)));
};

export const getMineForListing = async (req, res) => {
  const { listingId } = req.params;
  if (!isObjectId(listingId)) throw new ApiError(400, "Invalid listing id.");
  const request = await PurchaseRequest.findOne({ listing: listingId, buyer: req.user._id })
    .sort("-createdAt")
    .populate(REQUEST_POPULATE);
  res.json(request ? shapeRequest(request, req.user._id) : null);
};

const SELLER_MOVES = {
  pending: ["accepted", "rejected"],
  accepted: ["completed"],
};
const BUYER_MOVES = {
  pending: ["cancelled"],
  accepted: ["cancelled"],
};

export const updateStatus = async (req, res) => {
  const { status } = req.body ?? {};
  if (!isObjectId(req.params.id)) throw new ApiError(400, "Invalid request id.");
  const request = await PurchaseRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, "Request not found.");

  const isSeller = request.seller.toString() === req.user.id;
  const isBuyer = request.buyer.toString() === req.user.id;
  if (!isSeller && !isBuyer) throw new ApiError(403, "Not allowed.");

  const previous = request.status;
  const moves = isSeller ? SELLER_MOVES : BUYER_MOVES;
  if (!moves[previous]?.includes(status))
    throw new ApiError(400, `Cannot change status from ${previous} to ${status}.`);

  const release = () =>
    Listing.updateOne(
      { _id: request.listing, status: "reserved", buyer: { $in: [request.buyer, null] } },
      { $set: { status: "available", buyer: null } }
    );

  // Reserve first, with a condition, so two requests can't both be accepted.
  if (status === "accepted") {
    const { modifiedCount } = await Listing.updateOne(
      { _id: request.listing, status: "available" },
      { $set: { status: "reserved", buyer: request.buyer } }
    );
    if (!modifiedCount) throw new ApiError(400, "This listing is no longer available.");
  }

  const updated = await PurchaseRequest.findOneAndUpdate(
    { _id: request._id, status: previous },
    { $set: { status, ...(status === "completed" && { completedAt: new Date() }) } },
    { returnDocument: "after" }
  );
  if (!updated) {
    if (status === "accepted") await release();
    throw new ApiError(409, "This request has just changed. Refresh and try again.");
  }

  if (status === "accepted") {
    await PurchaseRequest.updateMany(
      { _id: { $ne: request._id }, listing: request.listing, status: "pending" },
      { $set: { status: "rejected" } }
    );
  }
  if (status === "completed") {
    await Listing.updateOne(
      { _id: request.listing },
      { $set: { status: "sold", buyer: request.buyer, soldAt: new Date() } }
    );
  }
  // A pending request never reserved anything, so only an accepted one frees the listing.
  if (previous === "accepted" && status === "cancelled") await release();

  res.json(updated);
};
