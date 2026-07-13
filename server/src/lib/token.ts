import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import config from "../config/env.js";
import { ApiError } from "../common/errors/api-error.js";
import type { Viewer } from "../types/question.types.js";

const secret = new TextEncoder().encode(config.auth.jwtSecret);
const ISSUER = "focusportal";
const ACCESS_TTL = "15m";

export const signAccessToken = ({ id, role }: Viewer): Promise<string> =>
  new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(secret);

export const verifyAccessToken = async (authorization?: string): Promise<Viewer> => {
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) throw new ApiError(401, "Unauthorized - you must be logged in");
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: ISSUER, algorithms: ["HS256"] });
    return { id: payload.sub!, role: payload.role === "admin" ? "admin" : "user" };
  } catch {
    throw new ApiError(401, "Session expired");
  }
};

export const createRefreshSecret = () => randomBytes(32).toString("base64url");
export const hashSecret = (secret: string) => createHash("sha256").update(secret).digest("hex");
