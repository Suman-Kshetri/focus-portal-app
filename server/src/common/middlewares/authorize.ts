import type { RequestHandler } from "express";
import { ApiError } from "../errors/api-error.js";
import type { Viewer } from "../../types/question.types.js";

// The token already carries the user id and role, so no database lookup is needed.
export { authenticate as attachViewer } from "./authenticate.js";

/** Allows only the listed roles. Must run after `authenticate`. */
export const requireRole =
  (...roles: Viewer["role"][]): RequestHandler =>
  (req, _res, next) => {
    if (!req.viewer) return next(new ApiError(401, "Unauthorized"));
    if (!roles.includes(req.viewer.role)) return next(new ApiError(403, "Forbidden"));
    next();
  };
