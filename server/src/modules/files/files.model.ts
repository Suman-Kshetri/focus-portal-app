import { model, Schema, type InferSchemaType } from "mongoose";

const folderSchema = new Schema(
  {
    folderName: { type: String, required: true, trim: true, maxlength: 100 },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parentFolder: { type: Schema.Types.ObjectId, ref: "DriveFolder", default: null },
  },
  { timestamps: true },
);
folderSchema.index({ owner: 1, parentFolder: 1, folderName: 1 }, { unique: true });

const fileSchema = new Schema(
  {
    fileName: { type: String, required: true, trim: true, maxlength: 200 },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    folder: { type: Schema.Types.ObjectId, ref: "DriveFolder", default: null },
    mimeType: { type: String, required: true },
    // 0 is valid: a new empty note
    size: { type: Number, required: true, min: 0 },
    key: { type: String, required: true, unique: true },
    uploadKey: { type: String, default: null },
    uploadUrlExpiresAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["pending", "ready", "deleting", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true },
);
fileSchema.index({ owner: 1, folder: 1, status: 1, createdAt: -1 });
fileSchema.index({ owner: 1, status: 1, uploadUrlExpiresAt: 1 });

export type FileDoc = InferSchemaType<typeof fileSchema>;

// New model names, so these never mix with the web app's "files" and "folders" data.
export const Folder = model("DriveFolder", folderSchema);
export const StoredFile = model("DriveFile", fileSchema);
