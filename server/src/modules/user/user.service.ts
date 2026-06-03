import type { Types } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "./user.repository.js";
import { UserProfileResponseDto } from "./dto/user-response.dto.js";
import type { ClerkUserData } from "./types/clerkData.types.js";

export const userService = {
  async getPublicProfile(username: string) {
    const user = await userRepository.findByUsername(username);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async getUserProfile(clerkId: string) {
    const user = await userRepository.findByClerkId(clerkId);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async findByClerkId(clerkId: string) {
    const user = await userRepository.findByClerkId(clerkId);
    return user ? UserProfileResponseDto(user) : null;
  },

  async updateUser(clerkId: string, updateData: Record<string, unknown>) {
    const user = await userRepository.findOneAndUpdate(clerkId, updateData);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async upsertFromClerk(userData: ClerkUserData) {
    const user = await userRepository.upsertFromClerk(userData);
    if (!user) throw new ApiError(500, "Unable to sync user");
    return UserProfileResponseDto(user);
  },

  async deleteByClerkId(clerkId: string) {
    await userRepository.deleteByClerkId(clerkId);
  },

  async adjustFollowersCounts(
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) {
    await userRepository.adjustFollowersCounts(followerId, followingId, delta);
  },
};
