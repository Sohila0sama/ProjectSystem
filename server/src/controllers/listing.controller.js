import mongoose from "mongoose";
import Listing from "../../models/Listing.js";
import ApiError from "../utils/ApiError.js";
import { toSellerDto } from "../utils/dto.js";
import { validateListing } from "../utils/validate.js";

// Fields a client is allowed to set. `seller` and `status` are never in this list:
// seller always comes from the token, and status is only changed by the purchase-request flow
// (accepted -> reserved, completed -> sold, cancelled -> available).
const ALLOWED = ["title", "description", "price", "category", "condition", "image"];

const pick = (body = {}) =>
  Object.fromEntries(Object.entries(body).filter(([key]) => ALLOWED.includes(key)));

const canModify = (listing, user) =>
  listing.seller.toString() === user.id || user.role === "moderator";

const assertValidId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid listing id.");
};

// GET /api/listings  (search, filters, sort, pagination)
export const getListings = async (req, res) => {
  const { q, search, category, condition, status, minPrice, maxPrice, sort, seller } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const filter = {};
  if (status) filter.status = status;
  else filter.status = { $ne: "sold" };
  const keyword = q || search;
  if (keyword) filter.$text = { $search: keyword };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (seller) {
    if (!mongoose.isValidObjectId(seller)) throw new ApiError(400, "Invalid seller id.");
    filter.seller = seller;
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
  };

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort(sortMap[sort] || sortMap.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Listing.countDocuments(filter),
  ]);

  res.json({ listings, page, pages: Math.ceil(total / limit), total });
};

// GET /api/listings/:id
export const getListing = async (req, res) => {
  assertValidId(req.params.id);
  const listing = await Listing.findById(req.params.id).populate({
    path: "seller",
    select: "name",
    populate: { path: "profile", select: "phone faculty avatar" },
  });
  if (!listing) throw new ApiError(404, "Listing not found.");
  const out = listing.toObject();
  out.seller = toSellerDto(out.seller);
  res.json(out);
};

// GET /api/listings/mine
export const getMyListings = async (req, res) => {
  const listings = await Listing.find({ seller: req.user.id }).sort("-createdAt");
  res.json(listings);
};

// POST /api/listings
export const createListing = async (req, res) => {
  const error = validateListing(req.body);
  if (error) throw new ApiError(400, error);

  const listing = await Listing.create({ ...pick(req.body), seller: req.user.id });
  res.status(201).json(listing);
};

// PUT /api/listings/:id  (owner or moderator)
export const updateListing = async (req, res) => {
  assertValidId(req.params.id);
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, "Listing not found.");
  if (!canModify(listing, req.user))
    throw new ApiError(403, "Not allowed to edit this listing.");

  const error = validateListing(req.body, { partial: true });
  if (error) throw new ApiError(400, error);

  Object.assign(listing, pick(req.body));
  await listing.save(); // runs the schema validators (enums, min price...)
  res.json(listing);
};

// DELETE /api/listings/:id  (owner or moderator)
export const deleteListing = async (req, res) => {
  assertValidId(req.params.id);
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, "Listing not found.");
  if (!canModify(listing, req.user))
    throw new ApiError(403, "Not allowed to delete this listing.");

  await listing.deleteOne();
  res.json({ message: "Listing deleted" });
};
