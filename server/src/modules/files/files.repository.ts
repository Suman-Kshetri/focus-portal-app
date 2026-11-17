import { Types } from "mongoose";
import { Folder, StoredFile } from "./files.model.js";

export const folderRepository = {
  findOwned: (owner: string, id: string) => Folder.findOne({ _id: id, owner }),
  children: (owner: string, parentFolder: string | null) =>
    Folder.find({ owner, parentFolder }).sort({ folderName: 1 }),
  childIds: (owner: string, parents: Types.ObjectId[]) =>
    Folder.find({ owner, parentFolder: { $in: parents } }).distinct("_id"),
  all: (owner: string) => Folder.find({ owner }).sort({ folderName: 1 }),
  create: (owner: string, folderName: string, parentFolder: string | null) =>
    Folder.create({ owner, folderName, parentFolder }),
  deleteMany: (owner: string, ids: Types.ObjectId[]) =>
    Folder.deleteMany({ owner, _id: { $in: ids } }),
};

export const fileRepository = {
  countReady: (owner: string) => StoredFile.countDocuments({ owner, status: "ready" }),
  findOwned: (owner: string, id: string) => StoredFile.findOne({ _id: id, owner }),
  findByName: (owner: string, folder: string | null, fileName: string) =>
    StoredFile.exists({ owner, folder, fileName, status: "ready" }),
  listReady: (owner: string, folder: string | null) =>
    StoredFile.find({ owner, folder, status: "ready" }).sort({ createdAt: -1 }),
  inFolders: (owner: string, folders: Types.ObjectId[]) =>
    StoredFile.find({ owner, folder: { $in: folders } }),
  stalePending: (owner: string, before: Date) =>
    StoredFile.find({
      owner,
      $or: [
        { status: "pending", createdAt: { $lt: before } },
        { status: "deleting", updatedAt: { $lt: before } },
      ],
    }),
  claimStalePending: (owner: string, id: Types.ObjectId, before: Date) =>
    StoredFile.findOneAndUpdate(
      {
        _id: id,
        owner,
        $or: [
          { status: "pending", createdAt: { $lt: before } },
          { status: "deleting", updatedAt: { $lt: before } },
        ],
      },
      { $set: { status: "deleting" } },
      { new: true },
    )
      .lean()
      .exec(),
  releaseCleanup: (owner: string, id: Types.ObjectId) =>
    StoredFile.updateOne({ _id: id, owner, status: "deleting" }, { $set: { status: "pending" } }),
  markReady: (
    owner: string,
    id: Types.ObjectId,
    update: { key?: string; size?: number; uploadKey?: string; uploadUrlExpiresAt?: Date },
  ) =>
    StoredFile.findOneAndUpdate(
      { _id: id, owner, status: "pending" },
      { $set: { status: "ready", ...update } },
      { new: true },
    )
      .lean()
      .exec(),
  markCancelled: (owner: string, id: Types.ObjectId, uploadUrlExpiresAt: Date) =>
    StoredFile.findOneAndUpdate(
      { _id: id, owner, status: { $in: ["pending", "ready"] } },
      { $set: { status: "cancelled", uploadUrlExpiresAt } },
      { new: true },
    )
      .lean()
      .exec(),
  cancelMany: (owner: string, ids: Types.ObjectId[]) =>
    StoredFile.updateMany({ owner, _id: { $in: ids } }, { $set: { status: "cancelled" } }),
  expiredUploadArtifacts: (owner: string, now: Date) =>
    StoredFile.find({
      owner,
      status: { $in: ["ready", "cancelled"] },
      uploadUrlExpiresAt: { $ne: null, $lte: now },
    }),
  clearUploadKeys: (owner: string, ids: Types.ObjectId[]) =>
    StoredFile.updateMany(
      { owner, _id: { $in: ids } },
      { $unset: { uploadKey: "", uploadUrlExpiresAt: "" } },
    ),
  commitEdit: (owner: string, id: Types.ObjectId, oldKey: string, key: string, size: number) =>
    StoredFile.findOneAndUpdate(
      { _id: id, owner, status: "ready", key: oldKey },
      { $set: { key, size } },
      { new: true },
    )
      .lean()
      .exec(),
  async usedBytes(owner: string): Promise<number> {
    // aggregate() does not cast strings to ObjectId on its own
    const [row] = await StoredFile.aggregate<{ total: number }>([
      {
        $match: {
          owner: new Types.ObjectId(owner),
          status: { $in: ["pending", "ready"] },
        },
      },
      { $group: { _id: null, total: { $sum: "$size" } } },
    ]);
    return row?.total ?? 0;
  },
  deleteMany: (owner: string, ids: Types.ObjectId[]) =>
    StoredFile.deleteMany({ owner, _id: { $in: ids } }),
};
