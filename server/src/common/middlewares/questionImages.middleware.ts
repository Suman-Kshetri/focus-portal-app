import multer from "multer";
import type { RequestHandler } from "express";
import { ApiError } from "../errors/api-error.js";

export const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 1024 * 1024; // keep small for serverless request limits
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, "Only JPEG, PNG and WebP images are allowed"));
  },
});

const MULTER_MESSAGES: Record<string, string> = {
  LIMIT_FILE_SIZE: "Each image must be 1 MB or smaller",
  LIMIT_FILE_COUNT: `At most ${MAX_IMAGES} images are allowed`,
  LIMIT_UNEXPECTED_FILE: `Send images in the "images" field, at most ${MAX_IMAGES}`,
};

/** Accepts multipart (images + fields) and passes plain JSON requests through untouched. */
export const uploadQuestionImages: RequestHandler = (req, res, next) => {
  uploader.array("images", MAX_IMAGES)(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return next(new ApiError(400, MULTER_MESSAGES[err.code] ?? err.message));
    }
    next(err);
  });
};
