import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "../user/user.repository.js";
import { UserProfileResponseDto } from "../user/dto/user-response.dto.js";
import { buildUsername } from "../user/user.utils.js";
import { verifyGoogleIdToken, type GoogleProfile } from "./google.js";
import { sessionService } from "./session.service.js";

const findOrCreateUser = async ({ isGoogleHosted, ...profile }: GoogleProfile) => {
  const byGoogleId = await userRepository.findByGoogleId(profile.googleId);
  if (byGoogleId) return byGoogleId;

  // Accounts created before this change have an email but no googleId yet
  const byEmail = await userRepository.findByEmail(profile.email);
  if (!byEmail) {
    return userRepository.create({ ...profile, username: buildUsername(profile.email) });
  }

  // Link only when Google owns the mailbox and no other Google account is attached
  const linked = isGoogleHosted
    ? await userRepository.linkGoogleId(byEmail._id, profile.googleId)
    : null;
  if (!linked) throw new ApiError(409, "This email belongs to another account");
  return linked;
};

export const authService = {
  async signInWithGoogle(idToken: string) {
    const profile = await verifyGoogleIdToken(idToken);
    const user = await findOrCreateUser(profile);
    const tokens = await sessionService.create(user._id.toString(), user.role);
    return { ...tokens, user: UserProfileResponseDto(user) };
  },
};
