import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { aj } from "../../lib/arcjet.js";

export const arcjetProtect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Clerk user if signed in, otherwise fall back to the IP address
    const { userId } = getAuth(req);
    const identifier = userId ?? req.ip ?? "anonymous";

    const decision = await aj.protect(req, {
      userId: identifier,
      requested: 1, // each request consumes 1 token
    });

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        res.status(429).json({
          error: "Too Many Requests",
          message: "Rate limit exceeded. Please try again later.",
        });
        return;
      }

      if (decision.reason.isBot()) {
        res.status(403).json({
          error: "Bot access denied",
          message: "Automated requests are not allowed.",
        });
        return;
      }

      res.status(403).json({
        error: "Forbidden",
        message: "Access denied by security policy.",
      });
      return;
    }

    // check for spoofed bots
    if (
      decision.results.some(
        (result) => result.reason.isBot() && result.reason.isSpoofed()
      )
    ) {
      res.status(403).json({
        error: "Spoofed bot detected",
        message: "Malicious bot activity detected.",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("Arcjet middleware error:", error);
    // fail open: let the request through if Arcjet is unavailable
    next();
  }
};