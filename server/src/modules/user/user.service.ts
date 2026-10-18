import type { Types } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import config from "../../config/env.js";
import { deleteImagesByUrl, publicIdFromUrl } from "../../utils/imageStorage.js";
import { CurrentUserResponseDto, UserProfileResponseDto } from "./dto/user-response.dto.js";
import { userRepository } from "./user.repository.js";
import type { UpdateProfileData } from "./user.validation.js";

const orNotFound = <T>(user: T | null): T => {
  if (!user) throw new ApiError(404, "User not found");
  return user;
};

const IMAGE_KEYS = ["profilePicture", "bannerImage"] as const;

// A new image must be one this user uploaded to our own Cloudinary account.
const isOwnImage = (url: string, userId: string) =>
  url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/`) &&
  Boolean(publicIdFromUrl(url)?.startsWith(`users/${userId}/`));

export const userService = {
  async getPublicProfile(username: string) {
    return UserProfileResponseDto(orNotFound(await userRepository.findByUsername(username)));
  },

  async getUserProfile(userId: string) {
    return CurrentUserResponseDto(orNotFound(await userRepository.findById(userId)));
  },

  async updateUser(userId: string, data: UpdateProfileData) {
    const before = orNotFound(await userRepository.findById(userId));
    const changed = IMAGE_KEYS.filter(
      (key) => data[key] !== undefined && data[key] !== before[key],
    );
    if (changed.some((key) => data[key] && !isOwnImage(data[key], userId))) {
      throw new ApiError(400, "Invalid image URL");
    }

    try {
      const user = orNotFound(await userRepository.updateById(userId, data));

      // Delete replaced images, but only from this user's own folder.
      // Covers removal too, where the new value is "".
      const replaced = changed
        .map((key) => before[key])
        .filter((url) => publicIdFromUrl(url)?.startsWith(`users/${userId}/`));
      await deleteImagesByUrl(replaced);

      return CurrentUserResponseDto(user);
    } catch (e) {
      // Duplicate key: email isn't editable here, so this is the username.
      if ((e as { code?: number }).code === 11000) {
        throw new ApiError(409, "Username is already taken");
      }
      throw e;
    }
  },

  async adjustFollowersCounts(
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) {
    await userRepository.adjustFollowersCounts(followerId, followingId, delta);
  },
};
