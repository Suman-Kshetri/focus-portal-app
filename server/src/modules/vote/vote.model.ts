import { Schema, model, type InferSchemaType } from "mongoose";

export const VOTE_TARGET_TYPES = ["Question", "Answer"] as const;
export type VoteTargetType = (typeof VOTE_TARGET_TYPES)[number];

const voteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: VOTE_TARGET_TYPES, required: true },
    target: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "targetType",
    },
    value: { type: Number, enum: [1, -1], required: true },
  },
  { timestamps: true },
);

// One vote per user per target. This index is what makes voting race-safe.
voteSchema.index({ user: 1, targetType: 1, target: 1 }, { unique: true });
// Cascade deletes and "who voted" lookups.
voteSchema.index({ targetType: 1, target: 1 });

export type VoteSchemaTypes = InferSchemaType<typeof voteSchema>;
export const Vote = model("Vote", voteSchema);
