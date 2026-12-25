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
  findOwned: (owner: string, id: string) => StoredFile.findOne({ _id: id, owner }),
  findByName: (owner: string, folder: string | null, fileName: string) =>
    StoredFile.exists({ owner, folder, fileName, status: "ready" }),
  listReady: (owner: string, folder: string | null) =>
    StoredFile.find({ owner, folder, status: "ready" }).sort({ createdAt: -1 }),
  inFolders: (owner: string, folders: Types.ObjectId[]) =>
    StoredFile.find({ owner, folder: { $in: folders } }),
  stalePending: (owner: string, before: Date) =>
    StoredFile.find({ owner, status: "pending", createdAt: { $lt: before } }),
  async usedBytes(owner: string): Promise<number> {
    // aggregate() does not cast strings to ObjectId on its own
    const [row] = await StoredFile.aggregate<{ total: number }>([
      { $match: { owner: new Types.ObjectId(owner) } },
      { $group: { _id: null, total: { $sum: "$size" } } },
    ]);
    return row?.total ?? 0;
  },
  deleteMany: (owner: string, ids: Types.ObjectId[]) =>
    StoredFile.deleteMany({ owner, _id: { $in: ids } }),
};
