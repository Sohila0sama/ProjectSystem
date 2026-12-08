import mongoose from "mongoose";
import User from "../../models/User.js";
import Listing from "../../models/Listing.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";
import Review from "../../models/Review.js";
import ApiError from "../utils/ApiError.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pageParams = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 20, 1), 100);
  return { page, limit };
};

// { _id: "sold", count: 3 } rows -> { sold: 3 }, with 0 for any key that has no rows
const countBy = async (Model, field, keys) => {
  const rows = await Model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  const result = Object.fromEntries(keys.map((key) => [key, 0]));
  rows.forEach((row) => { result[row._id] = row.count; });
  return result;
};

const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

// GET /api/admin/stats
export const getStats = async (req, res) => {
  const [usersByRole, listingsByStatus, listingsByCategory, requestsByStatus, reviews] =
    await Promise.all([
      countBy(User, "role", ["student", "moderator"]),
      countBy(Listing, "status", ["available", "reserved", "sold"]),
      countBy(Listing, "category", ["Textbooks", "Electronics", "Stationery", "Supplies"]),
      countBy(PurchaseRequest, "status", ["pending", "accepted", "rejected", "cancelled", "completed"]),
      Review.countDocuments(),
    ]);

  res.json({
    users: { total: sum(usersByRole), byRole: usersByRole },
    listings: { total: sum(listingsByStatus), byStatus: listingsByStatus, byCategory: listingsByCategory },
    requests: { total: sum(requestsByStatus), byStatus: requestsByStatus },
    reviews: { total: reviews },
  });
};

// GET /api/admin/users?q=&role=&page=&limit=
export const getUsers = async (req, res) => {
  const { q, role } = req.query;
  const { page, limit } = pageParams(req.query);

  const filter = {};
  if (role) filter.role = role;
  if (q) {
    const regex = new RegExp(escapeRegex(String(q)), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .populate({ path: "profile", select: "phone faculty avatar" })
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ users, page, pages: Math.ceil(total / limit), total });
};

// GET /api/admin/listings?q=&status=&category=&seller=&page=&limit=
// Unlike the public list, this one shows sold listings too.
export const getListings = async (req, res) => {
  const { q, status, category, seller } = req.query;
  const { page, limit } = pageParams(req.query);

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (q) filter.title = new RegExp(escapeRegex(String(q)), "i");
  if (seller) {
    if (!mongoose.isValidObjectId(seller)) throw new ApiError(400, "Invalid seller id.");
    filter.seller = seller;
  }

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .populate({ path: "seller", select: "name email" })
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(limit),
    Listing.countDocuments(filter),
  ]);

  res.json({ listings, page, pages: Math.ceil(total / limit), total });
};
