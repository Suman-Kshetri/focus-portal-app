import type { InferSchemaType } from "mongoose";
import { Schema, model } from "mongoose";

const followSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

// A user can follow another user only once
followSchema.index({ follower: 1, following: 1 }, { unique: true });
// "Who follows X?" listings, newest first
followSchema.index({ following: 1, _id: -1 });
// Who X follows, newest first
followSchema.index({ follower: 1, _id: -1 });

export type FollowSchemaType = InferSchemaType<typeof followSchema>;
export const Follow = model("Follow", followSchema);
