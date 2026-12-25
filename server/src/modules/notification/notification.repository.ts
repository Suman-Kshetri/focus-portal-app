import { Types } from "mongoose";
import { Notification, type NotificationType } from "./notificaton.model.js";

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
  async upsert(key: NotificationKey) {
    try {
      await Notification.updateOne(
        keyFilter(key),
        { $setOnInsert: { isRead: false } },
        { upsert: true },
      );
    } catch (err) {
      // Concurrent upsert hit the unique index: the doc exists, which is fine
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  },

  removeByKey(key: NotificationKey) {
    return Notification.deleteOne(keyFilter(key));
  },

  // Cascade when a question/answer/comment is deleted
  removeByRef(field: "question" | "answer" | "comment", id: Types.ObjectId) {
    return Notification.deleteMany({ [field]: id });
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

  countUnread(to: Types.ObjectId) {
    return Notification.countDocuments({ to, isRead: false });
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
