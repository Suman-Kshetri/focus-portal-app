import { Types } from "mongoose";
import { Follow } from "./follow.model.js";
import type { UserSchemaTypes } from "../user/user.model.js";

const isDuplicateKey = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;

export interface FollowRow {
  followId: Types.ObjectId;
  user: UserSchemaTypes | null; // null if account deleted
}

const cursorFilter = (cursor?: string) =>
  cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {};

const SUMMARY_FIELDS = "username firstName lastName profilePicture bio";

export const followRepository = {
  // true = new follow created, false = already following
  async create(follower: Types.ObjectId, following: Types.ObjectId): Promise<boolean> {
    try {
      await Follow.create({ follower, following });
      return true;
    } catch (error) {
      if (isDuplicateKey(error)) {
        return false;
      }
      throw error;
    }
  },

  // true = follow removed, false = not following
  async remove(follower: Types.ObjectId, following: Types.ObjectId): Promise<boolean> {
    const { deletedCount } = await Follow.deleteOne({ follower, following });
    return deletedCount === 1;
  },

  async exists(follower: Types.ObjectId, following: Types.ObjectId): Promise<boolean> {
    return (await Follow.exists({ follower, following })) !== null;
  },

  // fetching limit + 1 rows so service can determine if there are more rows to fetch or pages exists
  async findFollowers(
    userId: Types.ObjectId,
    limit: number,
    cursor?: string,
  ): Promise<FollowRow[]> {
    const rows = await Follow.find({ following: userId, ...cursorFilter(cursor) })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate<{ follower: UserSchemaTypes | null }>("follower", SUMMARY_FIELDS)
      .lean();

    return rows.map((row) => ({
      followId: row._id,
      user: row.follower,
    }));
  },

  async findFollowing(
    userId: Types.ObjectId,
    limit: number,
    cursor?: string,
  ): Promise<FollowRow[]> {
    const rows = await Follow.find({ follower: userId, ...cursorFilter(cursor) })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate<{ following: UserSchemaTypes | null }>("following", SUMMARY_FIELDS)
      .lean();

    return rows.map((row) => ({
      followId: row._id,
      user: row.following,
    }));
  },
};
