import type { Types } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "./user.repository.js";
import { UserProfileResponseDto } from "./dto/user-response.dto.js";

export const userService = {
  async getPublicProfile(username: string) {
    const user = await userRepository.findByUsername(username);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async getUserProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async updateUser(userId: string, updateData: Record<string, unknown>) {
    const user = await userRepository.updateById(userId, updateData);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async adjustFollowersCounts(
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) {
    await userRepository.adjustFollowersCounts(followerId, followingId, delta);
  },
};
