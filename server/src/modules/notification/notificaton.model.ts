import { Schema, model, type InferSchemaType } from "mongoose";

export const NOTIFICATION_TYPES = [
  "follow",
  "answer",
  "comment",
  "vote",
  "accepted_answer",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema(
  {
    from: { type: Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },

    question: { type: Schema.Types.ObjectId, ref: "Question", default: null },
    answer: { type: Schema.Types.ObjectId, ref: "Answer", default: null },
    comment: { type: Schema.Types.ObjectId, ref: "Comment", default: null },

    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Feed: newest first, cursor on _id
notificationSchema.index({ to: 1, _id: -1 });
// Unread badge count
notificationSchema.index({ to: 1, isRead: 1 });
// Dedupe: one notification per natural key (nulls count as values)
notificationSchema.index(
  { to: 1, from: 1, type: 1, question: 1, answer: 1, comment: 1 },
  { unique: true },
);
// Auto-delete after 90 days
notificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 90 },
);

export type NotificationSchemaTypes = InferSchemaType<
  typeof notificationSchema
>;
export const Notification = model("Notification", notificationSchema);
