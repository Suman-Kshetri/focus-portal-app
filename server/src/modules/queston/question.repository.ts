import type { ClientSession, QueryFilter, SortOrder } from "mongoose";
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
  countByAuthor: (author: string) => Question.countDocuments({ author }),

  countSolvedByAuthor: (author: string) =>
    Question.countDocuments({ author, acceptedAnswer: { $ne: null } }),

  create: (data: NewQuestion, session?: ClientSession | null) => {
    const question = new Question(data);
    return session ? question.save({ session }) : question.save();
  },

  /** Read model: populated author, plain object. */
  findRecordById: (id: string, session?: ClientSession | null) => {
    const query = Question.findById(id).populate("author", AUTHOR_FIELDS).lean<QuestionRecord>();
    return (session ? query.session(session) : query).exec();
  },

  findRecords: (
    filter: QueryFilter<QuestionSchemaTypes>,
    sort: Record<string, SortOrder>,
    limit: number,
    session?: ClientSession | null,
  ) => {
    const query = Question.find(filter)
      .sort(sort)
      .limit(limit)
      .populate("author", AUTHOR_FIELDS)
      .lean<QuestionRecord[]>();
    return (session ? query.session(session) : query).exec();
  },

  /** Hydrated document, for validated writes via `.save()`. */
  findDocById: (id: string, session?: ClientSession | null) => {
    const query = Question.findById(id);
    return (session ? query.session(session) : query).exec();
  },

  /** Minimal projection used by vote / answer / accept flows. */
  findMeta: (id: string, session?: ClientSession | null) => {
    const query = Question.findById(id).select("author votesScore acceptedAnswer").lean();
    return (session ? query.session(session) : query).exec();
  },

  /** Atomic `$inc`; returns the new score, or null if the question no longer exists. */
  incVotesScore: async (
    id: string,
    delta: number,
    session?: ClientSession | null,
  ): Promise<number | null> => {
    const updated = await Question.findByIdAndUpdate(
      id,
      { $inc: { votesScore: delta } },
      { new: true, projection: { votesScore: 1 }, ...(session ? { session } : {}) },
    )
      .lean()
      .exec();
    return updated ? updated.votesScore : null;
  },

  incAnswersCount: (id: string, delta: 1 | -1, session?: ClientSession | null) =>
    Question.updateOne(
      delta < 0 ? { _id: id, answersCount: { $gt: 0 } } : { _id: id },
      { $inc: { answersCount: delta } },
      session ? { session } : {},
    ).exec(),

  setAcceptedAnswer: (id: string, answerId: string | null, session?: ClientSession | null) =>
    Question.updateOne(
      { _id: id },
      { $set: { acceptedAnswer: answerId } },
      session ? { session } : {},
    ).exec(),

  /** Only clears if `answerId` is still the accepted one (safe against concurrent re-accepts). */
  clearAcceptedIf: (id: string, answerId: string, session?: ClientSession | null) =>
    Question.updateOne(
      { _id: id, acceptedAnswer: answerId },
      { $set: { acceptedAnswer: null } },
      session ? { session } : {},
    ).exec(),

  deleteById: (id: string, session?: ClientSession | null) =>
    Question.deleteOne({ _id: id }, session ? { session } : {}).exec(),
};
