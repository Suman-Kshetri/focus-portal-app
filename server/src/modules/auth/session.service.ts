import { isValidObjectId } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { createRefreshSecret, hashSecret, signAccessToken } from "../../lib/token.js";
import { userRepository } from "../user/user.repository.js";
import { Session } from "./session.model.js";

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_PREVIOUS_TOKEN_HASHES = 100;
const expiry = () => new Date(Date.now() + REFRESH_TTL_MS);
const invalid = () => new ApiError(401, "Session expired, please sign in again");

/** Refresh token format: "<sessionId>.<secret>" */
const parse = (refreshToken: string) => {
  const parts = refreshToken.split(".");
  if (parts.length !== 2) throw invalid();
  const [sessionId, secret] = parts;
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
    const session = await Session.findOne({
      _id: sessionId,
      expiresAt: { $gt: new Date() },
    }).lean();
    if (!session) throw invalid();

    if (session.tokenHash !== tokenHash) {
      if (session.previousTokenHashes?.includes(tokenHash)) {
        await Session.deleteOne({ _id: sessionId });
      }
      throw invalid();
    }

    // Finish all fallible preparation before consuming the current token.
    const user = await userRepository.findById(session.userId.toString());
    if (!user) {
      await Session.deleteOne({ _id: sessionId });
      throw invalid();
    }
    const secret = createRefreshSecret();
    const tokens = await issue(user._id.toString(), user.role, sessionId, secret);

    // Compare-and-swap last, so two requests cannot both win.
    const rotated = await Session.findOneAndUpdate(
      { _id: sessionId, tokenHash, expiresAt: { $gt: new Date() } },
      {
        $set: { tokenHash: hashSecret(secret), expiresAt: expiry() },
        $push: {
          previousTokenHashes: {
            $each: [tokenHash],
            $slice: -MAX_PREVIOUS_TOKEN_HASHES,
          },
        },
      },
      { returnDocument: "after" },
    ).lean();

    if (!rotated) {
      const latest = await Session.findById(sessionId).select("previousTokenHashes").lean();
      if (latest?.previousTokenHashes?.includes(tokenHash)) {
        await Session.deleteOne({ _id: sessionId });
      }
      throw invalid();
    }

    return tokens;
  },

  async revoke(refreshToken: string) {
    const { sessionId, tokenHash } = parse(refreshToken);
    const session = await Session.findById(sessionId).lean();
    if (!session) return;
    const knownCredential =
      session.tokenHash === tokenHash || session.previousTokenHashes?.includes(tokenHash);
    if (knownCredential) await Session.deleteOne({ _id: sessionId });
  },
};
