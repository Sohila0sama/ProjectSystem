// POST /upload  (multer on the server: max 5MB, jpg / png / webp, answers { url }).
// Shared by the Profile page (avatar) and the listing form (product photos).

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";

// Must match the field name used by multer on the server: upload.single("image").
// If the upload answers "Unexpected field", ask the backend leader and change it here.
export const UPLOAD_FIELD_NAME = "image";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Returns "" when the file is fine, otherwise a message for the user. */
export function validateImageFile(file) {
  if (!file) return "Please choose an image.";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Only JPG, PNG or WEBP images are allowed.";
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 5MB or smaller.";
  return "";
}

/**
 * Uploads one image and returns the URL EXACTLY as the server sent it
 * (e.g. "/uploads/abc.png"). Save that raw value in the database; the adapters
 * turn it into a full URL when we display it.
 */
export async function uploadImage(file) {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);

  let data;
  if (USE_MOCK) {
    data = await (await getMockApi()).upload(file);
  } else {
    const form = new FormData();
    form.append(UPLOAD_FIELD_NAME, file);
    data = (await api.post("/upload", form)).data;
  }

  const url = data?.url ?? data?.data?.url;
  if (!url) throw new Error("Upload failed: the server did not send an image URL.");
  return url;
}

// Must match upload.array("images", 5) on the server (POST /upload/multiple).
export const UPLOAD_MULTIPLE_FIELD_NAME = "images";
export const MAX_MULTIPLE_IMAGES = 5;

/**
 * Uploads several images at once (listing photos) and returns the array of raw URLs,
 * in the same order. Checks every file first so nothing is uploaded if one is invalid.
 */
export async function uploadImages(files) {
  const list = Array.from(files ?? []);
  if (list.length === 0) throw new Error("Please choose at least one image.");
  if (list.length > MAX_MULTIPLE_IMAGES) throw new Error(`You can upload up to ${MAX_MULTIPLE_IMAGES} images.`);
  for (const file of list) {
    const problem = validateImageFile(file);
    if (problem) throw new Error(`${file.name}: ${problem}`);
  }

  if (USE_MOCK) {
    const mock = await getMockApi();
    return Promise.all(list.map(async (file) => (await mock.upload(file)).url));
  }

  const form = new FormData();
  list.forEach((file) => form.append(UPLOAD_MULTIPLE_FIELD_NAME, file));
  const { data } = await api.post("/upload/multiple", form);

  const root = data?.data ?? data;
  const urls = (root?.urls ?? root?.files ?? root?.images ?? (Array.isArray(root) ? root : []))
    .map((item) => (typeof item === "string" ? item : item?.url))
    .filter(Boolean);
  if (urls.length === 0) throw new Error("Upload failed: the server did not send image URLs.");
  return urls;
}
