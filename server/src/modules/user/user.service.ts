import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "./user.repository.js";
import { publicProfileDto } from "./dto/user-response.dto.js";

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
};
