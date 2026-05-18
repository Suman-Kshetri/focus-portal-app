import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { ApiError } from "../errors/api-error.js";
import { User } from "../../modules/user/user.model.js";
import type { Viewer } from "../../types/question.types.js";

declare global {
  namespace Express {
    interface Request {
      viewer?: Viewer;
    }
  }
}

export const attachViewer: RequestHandler = async (req, _res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    return next(new ApiError(401, "Unauthorized - you must be logged in"));
  }

  const user = await User.findOne({ clerkId: userId }).select("_id role").lean();
  if (!user) {
    return next(new ApiError(403, "Profile not found - complete account setup first"));
  }

  req.viewer = { id: user._id.toString(), role: user.role === "admin" ? "admin" : "user" };
  next();
};
