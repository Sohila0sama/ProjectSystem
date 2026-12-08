import multer from "multer";
import ApiError from "../utils/ApiError.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// Files are kept in memory only long enough to be sent to Cloudinary.
// Nothing is written to this server's disk, so every teammate sees the same images.
export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new ApiError(400, "Only JPG, PNG or WEBP images are allowed."));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});
