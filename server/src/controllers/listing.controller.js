import mongoose from "mongoose";
import Listing from "../../models/Listing.js";
import ApiError from "../utils/ApiError.js";

export const getListings = async (req, res) => {
  const { q, search, category, condition, status, minPrice, maxPrice, sort } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const filter = {};
  if (status) filter.status = status;
  else filter.status = { $ne: "sold" };
  const keyword = q || search;
  if (keyword) filter.$text = { $search: keyword };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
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

export const getListing = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    throw new ApiError(400, "Invalid listing id.");

  const listing = await Listing.findById(req.params.id).populate(
    "seller",
    "name phone faculty avatar"
  );
  if (!listing) throw new ApiError(404, "Listing not found.");
  res.json(listing);
};
