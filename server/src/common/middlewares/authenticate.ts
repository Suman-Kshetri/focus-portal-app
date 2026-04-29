import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { ApiError } from "../errors/api-error.js";

export const authenticate: RequestHandler = (req, _res, next) => {
  const { userId } = getAuth(req);

  if (!userId) {
    return next(new ApiError(401, "Unauthorized - you must be logged in"));
  }

  next();
};
