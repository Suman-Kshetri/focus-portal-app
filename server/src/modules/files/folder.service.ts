import { Types } from "mongoose";
import { toFileDto } from "./file.service.js";
import { FilesError } from "./files.errors.js";
import { fileRepository, folderRepository } from "./files.repository.js";
import { USER_QUOTA_BYTES } from "./files.types.js";
import { deleteObjects } from "../../lib/tigris.js";

async function requireFolder(owner: string, id: string) {
  const folder = await folderRepository.findOwned(owner, id);
  if (!folder) throw new FilesError(404, "Folder not found");
  return folder;
}

/** Returns the chain from the top level down to the folder itself. */
async function pathTo(owner: string, id: string) {
  const path: { id: string; name: string }[] = [];
  const seen = new Set<string>();
  let currentId: string | null = id;
  while (currentId && !seen.has(currentId)) {
    seen.add(currentId);
    const folder: Awaited<ReturnType<typeof requireFolder>> = await requireFolder(owner, currentId);
    path.unshift({ id: currentId, name: folder.folderName });
    currentId = folder.parentFolder ? String(folder.parentFolder) : null;
  }
  return path;
}

export const folderService = {
  async contents(owner: string, folderId: string | null) {
    const folder = folderId ? await requireFolder(owner, folderId) : null;
    const [subFolders, files, usedBytes] = await Promise.all([
      folderRepository.children(owner, folderId),
      fileRepository.listReady(owner, folderId),
      fileRepository.usedBytes(owner),
    ]);
    return {
      folder,
      subFolders,
      files: files.map(toFileDto),
      usage: { usedBytes, quotaBytes: USER_QUOTA_BYTES },
    };
  },

  async create(owner: string, folderName: string, parentFolder: string | null) {
    if (parentFolder) await requireFolder(owner, parentFolder);
    return folderRepository.create(owner, folderName, parentFolder);
  },

  async rename(owner: string, id: string, folderName: string) {
    const folder = await requireFolder(owner, id);
    folder.folderName = folderName;
    return folder.save();
  },

  async move(owner: string, id: string, newParentId: string | null) {
    const folder = await requireFolder(owner, id);
    if (newParentId) {
      const targetPath = await pathTo(owner, newParentId);
      if (targetPath.some((step) => step.id === id)) {
        throw new FilesError(400, "Cannot move a folder into itself or its subfolder");
      }
    }
    folder.parentFolder = newParentId ? new Types.ObjectId(newParentId) : null;
    return folder.save();
  },

  async remove(owner: string, id: string) {
    const root = await requireFolder(owner, id);
    const folderIds: Types.ObjectId[] = [root._id];
    let level: Types.ObjectId[] = [root._id];
    while (level.length) {
      level = await folderRepository.childIds(owner, level);
      folderIds.push(...level);
    }
    const files = await fileRepository.inFolders(owner, folderIds);
    // Storage first: if it fails, the records remain and the delete can be retried.
    await deleteObjects(files.map((file) => file.key));
    await fileRepository.deleteMany(
      owner,
      files.map((file) => file._id),
    );
    await folderRepository.deleteMany(owner, folderIds);
  },

  path: pathTo,

  async allWithPaths(owner: string) {
    const folders = await folderRepository.all(owner);
    const byId = new Map(folders.map((folder) => [String(folder._id), folder]));

    return folders.map((folder) => {
      const pathArray: { id: string; name: string }[] = [];
      const seen = new Set<string>();
      let current: typeof folder | undefined = folder;
      while (current && !seen.has(String(current._id))) {
        seen.add(String(current._id));
        pathArray.unshift({ id: String(current._id), name: current.folderName });
        current = current.parentFolder ? byId.get(String(current.parentFolder)) : undefined;
      }
      return {
        id: String(folder._id),
        name: folder.folderName,
        parentFolder: folder.parentFolder ? String(folder.parentFolder) : null,
        path: pathArray.map((step) => step.name).join(" / "),
        pathArray,
      };
    });
  },
};
