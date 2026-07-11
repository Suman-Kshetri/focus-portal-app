import { OAuth2Client } from "google-auth-library";
import config from "../../config/env.js";
import { ApiError } from "../../common/errors/api-error.js";

const client = new OAuth2Client();

export interface GoogleProfile {
  googleId: string;
  email: string;
  isGoogleHosted: boolean;
  firstName: string;
  lastName: string;
  profilePicture: string;
}

export const verifyGoogleIdToken = async (idToken: string): Promise<GoogleProfile> => {
  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: config.auth.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Invalid Google token");
  }
  if (!payload?.email || !payload.email_verified) {
    throw new ApiError(401, "Google account email is not verified");
  }

  const email = payload.email.toLowerCase();
  return {
    googleId: payload.sub,
    email,
    isGoogleHosted: email.endsWith("@gmail.com") || Boolean(payload.hd),
    firstName: payload.given_name ?? "",
    lastName: payload.family_name ?? "",
    profilePicture: payload.picture ?? "",
  };
};
