import { Schema, model, type InferSchemaType } from 'mongoose';

export const NOTIFICATION_TYPES = [
  'follow',         
  'answer',         
  'comment',        
  'vote',           
  'accepted_answer',
] as const;

const notificationSchema = new Schema(
  {
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },

    // Where the notification should take the user (all null for 'follow')
    question: { type: Schema.Types.ObjectId, ref: 'Question', default: null },
    answer: { type: Schema.Types.ObjectId, ref: 'Answer', default: null },
    comment: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },

    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Notification list, newest first
notificationSchema.index({ to: 1, createdAt: -1 });
// Unread badge count
notificationSchema.index({ to: 1, isRead: 1 });
// Auto-delete after 90 days so the collection doesn't grow forever
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export type NotificationSchemaTypes = InferSchemaType<typeof notificationSchema>;
export const Notification = model('Notification', notificationSchema);