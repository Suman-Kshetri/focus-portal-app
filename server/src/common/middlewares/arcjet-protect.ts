import type { RequestHandler } from "express";
import { aj } from "../../lib/arcjet.js";
import { verifyAccessToken } from "../../lib/token.js";

export const arcjetProtect: RequestHandler = async (req, res, next) => {
  try {
    // Rate limit per user when signed in, otherwise per IP address
    const viewer = await verifyAccessToken(req.headers.authorization).catch(() => null);
    const decision = await aj.protect(req, {
      userId: viewer?.id ?? req.ip ?? "anonymous",
      requested: 1,
    });

    if (decision.isDenied()) {
      const limited = decision.reason.isRateLimit();
      res.status(limited ? 429 : 403).json({
        message: limited ? "Too many requests, try again shortly" : "Access denied",
      });
      return;
    }
  } catch (error) {
    // Fail open if Arcjet is unavailable
    console.error("Arcjet middleware error:", error);
  }
  next();
};
