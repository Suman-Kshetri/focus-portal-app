import { Schema, model } from 'mongoose';

const followSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    following: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// A user can follow another user only once
followSchema.index({ follower: 1, following: 1 }, { unique: true });
// "Who follows X?" listings, newest first
followSchema.index({ following: 1, createdAt: -1 });

export const Follow = model('Follow', followSchema);