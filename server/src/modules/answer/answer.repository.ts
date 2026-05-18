import type { QueryFilter } from "mongoose";
import { Answer, type AnswerSchemaTypes } from "./answer.model.js";
import type { AnswerRecord } from "../../types/question.types.js";

const AUTHOR_FIELDS = "username fullName avatar";

export const answerRepository = {
  create: (data: { question: string; author: string; body: string }) => Answer.create(data),

  findRecordById: (id: string) =>
    Answer.findById(id).populate("author", AUTHOR_FIELDS).lean<AnswerRecord>().exec(),

  findRecords: (filter: QueryFilter<AnswerSchemaTypes>, limit: number) =>
    Answer.find(filter)
      .sort({ votesScore: -1, _id: 1 })
      .limit(limit)
      .populate("author", AUTHOR_FIELDS)
      .lean<AnswerRecord[]>()
      .exec(),

  findDocById: (id: string) => Answer.findById(id).exec(),

  findMeta: (id: string) => Answer.findById(id).select("author question votesScore").lean().exec(),

  idsByQuestion: async (questionId: string): Promise<string[]> => {
    const rows = await Answer.find({ question: questionId }).select("_id").lean().exec();
    return rows.map((row) => row._id.toString());
  },

  incVotesScore: async (id: string, delta: number): Promise<number | null> => {
    const updated = await Answer.findByIdAndUpdate(
      id,
      { $inc: { votesScore: delta } },
      { new: true, projection: { votesScore: 1 } },
    )
      .lean()
      .exec();
    return updated ? updated.votesScore : null;
  },

  deleteById: (id: string) => Answer.deleteOne({ _id: id }).exec(),

  deleteByQuestion: (questionId: string) => Answer.deleteMany({ question: questionId }).exec(),
};
