import Cart from "../../models/Cart.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";
import ApiError from "../utils/ApiError.js";
import Listing from "../../models/Listing.js";
import mongoose from "mongoose";

export const checkout = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.listing");
  if (!cart || cart.items.length === 0)
    throw new ApiError(400, "Your cart is empty.");

  const message = String(req.body?.message ?? "").trim().slice(0, 300);
  const created = [];
  const skipped = [];

  for (const { listing } of cart.items) {
    if (!listing) continue; 
    if (listing.status !== "available") {
      skipped.push({ listing: listing._id, reason: "Not available" });
      continue;
    }
    if (listing.seller.toString() === req.user.id) {
      skipped.push({ listing: listing._id, reason: "Your own listing" });
      continue;
    }
    try {
      const request = await PurchaseRequest.create({
        listing: listing._id,
        buyer: req.user._id,
        seller: listing.seller,
        message,
      });
      created.push(request);
    } catch (err) {
      if (err.code === 11000) {
        skipped.push({ listing: listing._id, reason: "Already requested" });
        continue;
      }
      throw err;
    }
  }

  if (created.length === 0)
    throw new ApiError(400, "No request could be created from your cart.");

  const done = new Set(created.map((r) => r.listing.toString()));
  cart.items = cart.items.filter((i) => !done.has(i.listing?._id.toString()));
  await cart.save();

  res.status(201).json({ requests: created, skipped });
};

export const getSent = async (req, res) => {
  const requests = await PurchaseRequest.find({ buyer: req.user._id })
    .sort("-createdAt")
    .populate("listing", "title price image status")
    .populate("seller", "name");
  res.json(requests);
};

export const getReceived = async (req, res) => {
  const requests = await PurchaseRequest.find({ seller: req.user._id })
    .sort("-createdAt")
    .populate("listing", "title price image status")
    .populate("buyer", "name");
  res.json(requests);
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
  const request = await PurchaseRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, "Request not found.");

  const isSeller = request.seller.toString() === req.user.id;
  const isBuyer = request.buyer.toString() === req.user.id;
  if (!isSeller && !isBuyer) throw new ApiError(403, "Not allowed.");

  const moves = isSeller ? SELLER_MOVES : BUYER_MOVES;
  if (!moves[request.status]?.includes(status))
    throw new ApiError(400, `Cannot change status from ${request.status} to ${status}.`);

  const listing = await Listing.findById(request.listing);

  if (status === "accepted") {
    if (!listing || listing.status !== "available")
      throw new ApiError(400, "This listing is no longer available.");
    listing.status = "reserved";
    await listing.save();
  }
  if (status === "completed" && listing) {
    listing.status = "sold";
    listing.buyer = request.buyer;
    listing.soldAt = new Date();
    await listing.save();
    request.completedAt = new Date();
  }
  if ((status === "rejected" || status === "cancelled") && listing?.status === "reserved") {
    listing.status = "available";
    await listing.save();
  }

  request.status = status;
  await request.save();
  res.json(request);
};

export const getByListing = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.listingId))
    throw new ApiError(400, "Invalid listing id.");

  const listing = await Listing.findById(req.params.listingId);
  if (!listing) throw new ApiError(404, "Listing not found.");

  const isSeller = listing.seller.toString() === req.user.id;
  const filter = isSeller
    ? { listing: listing._id }
    : { listing: listing._id, buyer: req.user._id };

  const requests = await PurchaseRequest.find(filter)
    .sort("-createdAt")
    .populate("buyer", "name")
    .populate("seller", "name");

  res.json(requests);
};