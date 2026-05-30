import type { Types } from "mongoose";
import type { VoteTargetType } from "./vote.model.js";
import { answerRepository } from "../answer/answer.repository.js";
import { questionRepository } from "../queston/question.repository.js";
import { voteRepository } from "./vote.repository.js";
import type { VoteState } from "../../types/question.types.js";
import { ApiError } from "../../common/errors/api-error.js";

interface Votable {
  findMeta(id: string): Promise<{ author: Types.ObjectId; votesScore: number } | null>;
  incVotesScore(id: string, delta: number): Promise<number | null>;
}

const TARGETS: Record<VoteTargetType, Votable> = {
  Question: questionRepository,
  Answer: answerRepository,
};

export interface VoteResult {
  votesScore: number;
  myVote: VoteState;
}

export const voteService = {
  async cast(
    viewerId: string,
    targetType: VoteTargetType,
    targetId: string,
    value: VoteState,
  ): Promise<VoteResult> {
    const target = TARGETS[targetType];

    const meta = await target.findMeta(targetId);
    if (!meta) throw new ApiError(404, `${targetType} not found`);
    if (meta.author.toString() === viewerId) {
      throw new ApiError(403, "You cannot vote on your own post");
    }

    const previous =
      value === 0
        ? await voteRepository.remove(viewerId, targetType, targetId)
        : await voteRepository.upsert(viewerId, targetType, targetId, value);

    const delta = value - previous;
    if (delta === 0) return { votesScore: meta.votesScore, myVote: value };

    const votesScore = await target.incVotesScore(targetId, delta);
    return { votesScore: votesScore ?? meta.votesScore + delta, myVote: value };
  },
};
