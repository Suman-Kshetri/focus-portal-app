import { isValidObjectId } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { createRefreshSecret, hashSecret, signAccessToken } from "../../lib/token.js";
import { userRepository } from "../user/user.repository.js";
import { Session } from "./session.model.js";

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const expiry = () => new Date(Date.now() + REFRESH_TTL_MS);
const invalid = () => new ApiError(401, "Session expired, please sign in again");

/** Refresh token format: "<sessionId>.<secret>" */
const parse = (refreshToken: string) => {
  const [sessionId, secret] = refreshToken.split(".");
  if (!sessionId || !secret || !isValidObjectId(sessionId)) throw invalid();
  return { sessionId, tokenHash: hashSecret(secret) };
};

const issue = async (userId: string, role: string, sessionId: string, secret: string) => ({
  accessToken: await signAccessToken({ id: userId, role: role === "admin" ? "admin" : "user" }),
  refreshToken: `${sessionId}.${secret}`,
});

export const sessionService = {
  async create(userId: string, role: string) {
    const secret = createRefreshSecret();
    const session = await Session.create({
      userId,
      tokenHash: hashSecret(secret),
      expiresAt: expiry(),
    });
    return issue(userId, role, session.id, secret);
  },

  /** Every refresh token works once. Reusing an old one revokes the whole session. */
  async rotate(refreshToken: string) {
    const { sessionId, tokenHash } = parse(refreshToken);
    const secret = createRefreshSecret();

    // Match and replace in one atomic operation, so two requests cannot both win
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, tokenHash, expiresAt: { $gt: new Date() } },
      { $set: { tokenHash: hashSecret(secret), expiresAt: expiry() } },
      { returnDocument: "after" },
    ).lean();

    if (!session) {
      await Session.deleteOne({ _id: sessionId });
      throw invalid();
    }

    const user = await userRepository.findById(session.userId.toString());
    if (!user) {
      await Session.deleteOne({ _id: sessionId });
      throw invalid();
    }
    return issue(user._id.toString(), user.role, sessionId, secret);
  },

  async revoke(refreshToken: string) {
    const { sessionId, tokenHash } = parse(refreshToken);
    await Session.deleteOne({ _id: sessionId, tokenHash });
  },
};
