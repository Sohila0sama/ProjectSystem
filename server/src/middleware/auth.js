import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import ApiError from "../utils/ApiError.js";

export const protect = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new ApiError(401, "Not logged in.");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired token.");
  }

  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, "User no longer exists.");
  req.user = user;
  next();
};

export const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, "You do not have permission to perform this action."));
  }
  next();
};
