import type { Request } from "express";
import { getAuth } from "@clerk/express";
import { ApiError } from "../common/errors/api-error.js";

export const getUserId = (req: Request): string => {
  const { userId } = getAuth(req);
  if (!userId) throw new ApiError(401, "Unauthorized - you must be logged in");
  return userId;
};
