import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "./user.repository.js";
import { publicProfileDto } from "./dto/user-response.dto.js";
import type { ClerkUserData } from "./types/clerkData.types.js";
import type { Types } from "mongoose";

export const userService = {
  async getPublicProfile(username: string) {
    const user = await userRepository.findByUsername(username);
    if (!user) throw new ApiError(404, "User not found");
    return publicProfileDto(user);
  },

  async updateUser(clerkId: string, updateData: Record<string, any>) {
    const updatedUser = await userRepository.findOneAndUpdate(
      clerkId,
      updateData,
    );
    if (!updatedUser) throw new ApiError(404, "User not found");
    return publicProfileDto(updatedUser);
  },
  
  async createUser(userData: ClerkUserData) {
    const user = await userRepository.create(userData);
    return publicProfileDto(user);
  },

  async getUserProfile(clerkId: string) {
    const user = await userRepository.findByClerkId(clerkId);
    if (!user) throw new ApiError(404, "User not found");
    return publicProfileDto(user);
  },

  async adjustFollowersCounts(
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) {
    await userRepository.adjustFollowersCounts(
      followerId,
      followingId,
      delta,
    );
  },
  
};
