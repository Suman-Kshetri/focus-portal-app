import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "../user/user.repository.js";
import { userService } from "../user/user.service.js";
import { followRepository, type FollowRow } from "./follow.repository.js";
import type { ListQuery } from "./follow.validaton.js";
import { UserProfileResponseDto } from "../user/dto/user-response.dto.js";
import { notificationService } from "../notification/notification.service.js";
import { withTransaction } from "../../db/transaction.js";

const toPage = (rows: FollowRow[], limit: number) => {
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];

  return {
    // deleted accounts (user === null) are skipped
    items: page.flatMap((row) =>
      row.user
        ? [UserProfileResponseDto(row.user as Parameters<typeof UserProfileResponseDto>[0])]
        : [],
    ),
    nextCursor: hasMore && last ? String(last.followId) : null,
  };
};

export const followService = {
  async follow(userId: string, targetUsername: string) {
    const [me, targetUser] = await Promise.all([
      userRepository.findById(userId),
      userRepository.findByUsername(targetUsername),
    ]);
    if (!me || !targetUser) {
      throw new ApiError(404, "User not found");
    }
    if (me._id.equals(targetUser._id)) {
      throw new ApiError(400, "You cannot follow yourself");
    }

    await withTransaction(async (session) => {
      if (await followRepository.exists(me._id, targetUser._id, session)) return;
      await followRepository.create(me._id, targetUser._id, session);
      await userService.adjustFollowersCounts(me._id, targetUser._id, 1, session);
      await notificationService.notifyFollow(me._id, targetUser._id, session);
    });
    return { following: true };
  },

  async unfollow(userId: string, targetUsername: string) {
    const [me, targetUser] = await Promise.all([
      userRepository.findById(userId),
      userRepository.findByUsername(targetUsername),
    ]);

    if (!me || !targetUser) {
      throw new ApiError(404, "Users not found");
    }

    await withTransaction(async (session) => {
      const removed = await followRepository.remove(me._id, targetUser._id, session);
      if (!removed) return;
      await userService.adjustFollowersCounts(me._id, targetUser._id, -1, session);
      await notificationService.removeFollow(me._id, targetUser._id, session);
    });
    return { following: false };
  },

  async getFollowStatus(userId: string, targetUsername: string) {
    const [me, targetUser] = await Promise.all([
      userRepository.findById(userId),
      userRepository.findByUsername(targetUsername),
    ]);

    if (!me || !targetUser) {
      throw new ApiError(404, "Users not found");
    }
    return { following: await followRepository.exists(me._id, targetUser._id) };
  },

  async getFollowers(username: string, { limit, cursor }: ListQuery) {
    const user = await userRepository.findByUsername(username);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return toPage(await followRepository.findFollowers(user._id, limit, cursor), limit);
  },

  async getFollowing(username: string, { limit, cursor }: ListQuery) {
    const user = await userRepository.findByUsername(username);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return toPage(await followRepository.findFollowing(user._id, limit, cursor), limit);
  },
};
