import Listing from "../../models/Listing.js";
import ApiError from "../utils/ApiError.js";

const ALLOWED = ["title", "description", "price", "category", "condition", "image"];

const pick = (body) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));

const canModify = (listing, user) =>
  listing.seller.toString() === user.id || user.role === "moderator";

export const createListing = async (req, res, next) => {
  try {
    const listing = await Listing.create({
      ...pick(req.body),
      seller: req.user.id,
    });
    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (!canModify(listing, req.user))
      throw new ApiError(403, "Not allowed to edit this listing");

    Object.assign(listing, pick(req.body));
    await listing.save();
    res.json(listing);
  } catch (err) {
    next(err);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (!canModify(listing, req.user))
      throw new ApiError(403, "Not allowed to delete this listing");

    await listing.deleteOne();
    res.json({ message: "Listing deleted" });
  } catch (err) {
    next(err);
  }
};

export const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ seller: req.user.id }).sort("-createdAt");
    res.json(listings);
  } catch (err) {
    next(err);
  }
};