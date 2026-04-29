import { User } from "./user.model.js";

export const userRepository = {
  // ...existing methods (findByClerkId, upsertFromClerk, deleteByClerkId)

  findByUsername: (username: string) =>
    User.findOne({ username: username.toLowerCase() }).lean(),

  findOneAndUpdate: (clerkId: string, updateData: Record<string, any>) =>
    User.findOneAndUpdate(
      { clerkId: clerkId },
      { $set: updateData },
      { new: true },
    ).lean(),
};
