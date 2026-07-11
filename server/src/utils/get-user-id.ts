import type { Request } from "express";
import { ApiError } from "../common/errors/api-error.js";

/** The MongoDB _id of the signed-in user. Requires `authenticate` on the route. */
export const getUserId = (req: Request): string => {
  if (!req.viewer) throw new ApiError(401, "Unauthorized - you must be logged in");
  return req.viewer.id;
};
