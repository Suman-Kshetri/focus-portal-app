import type { RequestHandler } from "express";
import { verifyAccessToken } from "../../lib/token.js";
import type { Viewer } from "../../types/question.types.js";

declare global {
  namespace Express {
    interface Request {
      viewer?: Viewer;
    }
  }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    req.viewer = await verifyAccessToken(req.headers.authorization);
    next();
  } catch (error) {
    next(error);
  }
};
