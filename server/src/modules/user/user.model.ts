import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    // sparse: accounts not yet linked to Google have no value
    googleId: { type: String, unique: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    username: { type: String, required: true, unique: true },
    profilePicture: { type: String, default: "" },
    bannerImage: { type: String, default: "" },
    bio: { type: String, default: "", maxLength: 150 },
    location: { type: String, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.googleId;
        return ret;
      },
    },
  },
);

export type UserSchemaTypes = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
