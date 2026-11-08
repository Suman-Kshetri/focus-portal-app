import { Types, type ClientSession } from "mongoose";
import { Notification, type NotificationType } from "./notificaton.model.js";
import { User } from "../user/user.model.js";
import { Question } from "../queston/question.model.js";

export type NotificationKey = {
  from: Types.ObjectId;
  to: Types.ObjectId;
  type: NotificationType;
  question?: Types.ObjectId | null;
  answer?: Types.ObjectId | null;
  comment?: Types.ObjectId | null;
};

// coalescing operator (??)
const keyFilter = (k: NotificationKey) => ({
  from: k.from,
  to: k.to,
  type: k.type,
  question: k.question ?? null,
  answer: k.answer ?? null,
  comment: k.comment ?? null,
});

export const notificationRepository = {
  async upsert(key: NotificationKey, session?: ClientSession | null) {
    const write = () =>
      Notification.updateOne(
        keyFilter(key),
        { $setOnInsert: { isRead: false } },
        { upsert: true, ...(session ? { session } : {}) },
      ).exec();

    if (session) {
      await write();
      return;
    }
    try {
      await write();
    } catch (err) {
      // Concurrent upsert hit the unique index: the doc exists, which is fine
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  },

  removeByKey(key: NotificationKey, session?: ClientSession | null) {
    return Notification.deleteOne(keyFilter(key), session ? { session } : {}).exec();
  },

  // Cascade when a question/answer/comment is deleted
  removeByRef(
    field: "question" | "answer" | "comment",
    id: Types.ObjectId,
    session?: ClientSession | null,
  ) {
    return Notification.deleteMany({ [field]: id }, session ? { session } : {}).exec();
  },

  // Fetches limit + 1 so the service can compute hasMore
  findByTo(to: Types.ObjectId, limit: number, cursor?: string) {
    return Notification.find({
      to,
      ...(cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}),
    })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate("from", "username firstName lastName profilePicture")
      .populate("question", "title")
      .lean();
  },

  async countUnread(to: Types.ObjectId) {
    const [row] = await Notification.aggregate<{ count: number }>([
      { $match: { to, isRead: false } },
      {
        $lookup: {
          from: User.collection.name,
          localField: "from",
          foreignField: "_id",
          as: "sender",
        },
      },
      { $match: { "sender.0": { $exists: true } } },
      {
        $lookup: {
          from: Question.collection.name,
          localField: "question",
          foreignField: "_id",
          as: "parentQuestion",
        },
      },
      {
        $match: {
          $or: [{ type: "follow" }, { "parentQuestion.0": { $exists: true } }],
        },
      },
      { $count: "count" },
    ]).exec();
    return row?.count ?? 0;
  },

  markRead(id: string, to: Types.ObjectId) {
    return Notification.findOneAndUpdate(
      { _id: id, to },
      { $set: { isRead: true } },
      { new: true },
    ).lean();
  },

  async markAllRead(to: Types.ObjectId) {
    const res = await Notification.updateMany({ to, isRead: false }, { $set: { isRead: true } });
    return res.modifiedCount;
  },

  async removeById(id: string, to: Types.ObjectId) {
    const res = await Notification.deleteOne({ _id: id, to });
    return res.deletedCount > 0;
  },
};
