import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "./user.repository.js";
import { UserProfileResponseDto } from "./dto/user-response.dto.js";
import type { ClerkUserData } from "./types/clerkData.types.js";
import type { Types } from "mongoose";

export const userService = {
  async getPublicProfile(username: string) {
    const user = await userRepository.findByUsername(username);
    if (!user) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(user);
  },

  async updateUser(clerkId: string, updateData: Record<string, any>) {
    const updatedUser = await userRepository.findOneAndUpdate(clerkId, updateData);
    if (!updatedUser) throw new ApiError(404, "User not found");
    return UserProfileResponseDto(updatedUser);
  },

  async createUser(userData: ClerkUserData) {
    const user = await userRepository.create(userData);
    return UserProfileResponseDto(user);
  },

  async getUserProfile(clerkId: string) {
    const user = await userRepository.findByClerkId(clerkId);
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
  async findByClerkId(clerkId: string) {
    const user = await userRepository.findByClerkId(clerkId);
    return user ? UserProfileResponseDto(user) : null;
  },
};
