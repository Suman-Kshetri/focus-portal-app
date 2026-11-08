import type { ClientSession, QueryFilter } from "mongoose";
import { Answer, type AnswerSchemaTypes } from "./answer.model.js";
import type { AnswerRecord } from "../../types/question.types.js";

const AUTHOR_FIELDS = "username firstName lastName profilePicture";

export const answerRepository = {
  create: (
    data: { question: string; author: string; body: string },
    session?: ClientSession | null,
  ) => {
    const answer = new Answer(data);
    return session ? answer.save({ session }) : answer.save();
  },

  findRecordById: (id: string, session?: ClientSession | null) => {
    const query = Answer.findById(id).populate("author", AUTHOR_FIELDS).lean<AnswerRecord>();
    return (session ? query.session(session) : query).exec();
  },

  findRecords: (
    filter: QueryFilter<AnswerSchemaTypes>,
    limit: number,
    session?: ClientSession | null,
  ) => {
    const query = Answer.find(filter)
      .sort({ votesScore: -1, _id: 1 })
      .limit(limit)
      .populate("author", AUTHOR_FIELDS)
      .lean<AnswerRecord[]>();
    return (session ? query.session(session) : query).exec();
  },

  findDocById: (id: string, session?: ClientSession | null) => {
    const query = Answer.findById(id);
    return (session ? query.session(session) : query).exec();
  },

  findMeta: (id: string, session?: ClientSession | null) => {
    const query = Answer.findById(id).select("author question votesScore").lean();
    return (session ? query.session(session) : query).exec();
  },

  idsByQuestion: async (questionId: string, session?: ClientSession | null): Promise<string[]> => {
    const query = Answer.find({ question: questionId }).select("_id").lean();
    const rows = await (session ? query.session(session) : query).exec();
    return rows.map((row) => row._id.toString());
  },

  incVotesScore: async (
    id: string,
    delta: number,
    session?: ClientSession | null,
  ): Promise<number | null> => {
    const updated = await Answer.findByIdAndUpdate(
      id,
      { $inc: { votesScore: delta } },
      { new: true, projection: { votesScore: 1 }, ...(session ? { session } : {}) },
    )
      .lean()
      .exec();
    return updated ? updated.votesScore : null;
  },

  deleteById: (id: string, session?: ClientSession | null) =>
    Answer.deleteOne({ _id: id }, session ? { session } : {}).exec(),

  deleteByQuestion: (questionId: string, session?: ClientSession | null) =>
    Answer.deleteMany({ question: questionId }, session ? { session } : {}).exec(),
};
