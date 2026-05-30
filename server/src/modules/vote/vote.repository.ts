import { Vote, type VoteTargetType } from "./vote.model.js";
import type { VoteState, VoteValue } from "../../types/question.types.js";

const DUPLICATE_KEY = 11000;

const isDuplicateKey = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: number }).code === DUPLICATE_KEY;

export const voteRepository = {
  upsert: async (
    user: string,
    targetType: VoteTargetType,
    target: string,
    value: VoteValue,
  ): Promise<VoteState> => {
    const run = () =>
      Vote.findOneAndUpdate(
        { user, targetType, target },
        { $set: { value } },
        { upsert: true, new: false },
      )
        .lean()
        .exec();

    try {
      const previous = await run();
      return (previous?.value as VoteValue | undefined) ?? 0;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const previous = await run();
      return (previous?.value as VoteValue | undefined) ?? 0;
    }
  },

  /** Removes the viewer's vote and returns what it was (0 if there was none). */
  remove: async (user: string, targetType: VoteTargetType, target: string): Promise<VoteState> => {
    const previous = await Vote.findOneAndDelete({ user, targetType, target }).lean().exec();
    return (previous?.value as VoteValue | undefined) ?? 0;
  },

  /** One query for a whole page: targetId -> viewer's vote. */
  findForTargets: async (
    user: string,
    targetType: VoteTargetType,
    targets: string[],
  ): Promise<Map<string, VoteValue>> => {
    if (targets.length === 0) return new Map();
    const votes = await Vote.find({
      user,
      targetType,
      target: { $in: targets },
    })
      .select("target value")
      .lean()
      .exec();
    return new Map(votes.map((vote) => [vote.target.toString(), vote.value as VoteValue]));
  },

  deleteForTargets: (targetType: VoteTargetType, targets: string[]) =>
    targets.length === 0
      ? Promise.resolve()
      : Vote.deleteMany({ targetType, target: { $in: targets } }).exec(),
};
