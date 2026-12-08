import { v2 as cloudinary } from "cloudinary";
import ApiError from "../utils/ApiError.js";

// Read lazily (not at import time) so dotenv has already filled process.env.
function configure() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new ApiError(
      500,
      "Image storage is not configured. Add the CLOUDINARY_* values to server/.env."
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Uploads an image Buffer to Cloudinary and resolves with its public https URL. */
export function uploadBuffer(buffer, folder = "pickify") {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        // keep the stored picture reasonably small
        transformation: [{ width: 1200, crop: "limit", quality: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(new ApiError(502, "Could not store the image. Please try again."));
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}
