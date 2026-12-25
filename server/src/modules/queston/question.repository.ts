import type { QueryFilter, SortOrder } from "mongoose";
import { Question, type QuestionSchemaTypes } from "./question.model.js";
import type { QuestionRecord } from "../../types/question.types.js";

const AUTHOR_FIELDS = "username firstName lastName profilePicture";
export interface NewQuestion {
  author: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
}

export const questionRepository = {
  create: (data: NewQuestion) => Question.create(data),

  /** Read model: populated author, plain object. */
  findRecordById: (id: string) =>
    Question.findById(id).populate("author", AUTHOR_FIELDS).lean<QuestionRecord>().exec(),

  findRecords: (
    filter: QueryFilter<QuestionSchemaTypes>,
    sort: Record<string, SortOrder>,
    limit: number,
  ) =>
    Question.find(filter)
      .sort(sort)
      .limit(limit)
      .populate("author", AUTHOR_FIELDS)
      .lean<QuestionRecord[]>()
      .exec(),

  /** Hydrated document, for validated writes via `.save()`. */
  findDocById: (id: string) => Question.findById(id).exec(),

  /** Minimal projection used by vote / answer / accept flows. */
  findMeta: (id: string) =>
    Question.findById(id).select("author votesScore acceptedAnswer").lean().exec(),

  /** Atomic `$inc`; returns the new score, or null if the question no longer exists. */
  incVotesScore: async (id: string, delta: number): Promise<number | null> => {
    const updated = await Question.findByIdAndUpdate(
      id,
      { $inc: { votesScore: delta } },
      { new: true, projection: { votesScore: 1 } },
    )
      .lean()
      .exec();
    return updated ? updated.votesScore : null;
  },

  incAnswersCount: (id: string, delta: 1 | -1) =>
    Question.updateOne(delta < 0 ? { _id: id, answersCount: { $gt: 0 } } : { _id: id }, {
      $inc: { answersCount: delta },
    }).exec(),

  setAcceptedAnswer: (id: string, answerId: string | null) =>
    Question.updateOne({ _id: id }, { $set: { acceptedAnswer: answerId } }).exec(),

  /** Only clears if `answerId` is still the accepted one (safe against concurrent re-accepts). */
  clearAcceptedIf: (id: string, answerId: string) =>
    Question.updateOne(
      { _id: id, acceptedAnswer: answerId },
      { $set: { acceptedAnswer: null } },
    ).exec(),

  deleteById: (id: string) => Question.deleteOne({ _id: id }).exec(),
};
