import { randomUUID } from "node:crypto";
import ExcelJS from "exceljs";
import mammoth from "mammoth";
import { Types } from "mongoose";
import { FilesError } from "./files.errors.js";
import { StoredFile } from "./files.model.js";
import { fileRepository, folderRepository } from "./files.repository.js";
import { fileTypeOf, isEditable, MAX_EDIT_BYTES, MIME, USER_QUOTA_BYTES } from "./files.types.js";
import {
  copyObject,
  deleteObjects,
  getObject,
  headObject,
  presignGet,
  presignUpload,
  putObject,
  UPLOAD_URL_TTL_SECONDS,
} from "../../lib/tigris.js";
import { withDriveLock } from "./files.lock.js";

const STALE_PENDING_MS = 60 * 60 * 1000;
const UPLOAD_URL_TTL_MS = UPLOAD_URL_TTL_SECONDS * 1000;

// Keys never contain user input, so rename and move don't touch storage.
const newKey = (owner: string) => `users/${owner}/${randomUUID()}`;

async function requireFile(owner: string, id: string) {
  const file = await fileRepository.findOwned(owner, id);
  if (!file || file.status !== "ready") throw new FilesError(404, "File not found");
  return file;
}

async function requireTargetFolder(owner: string, id: string | null) {
  if (id && !(await folderRepository.findOwned(owner, id))) {
    throw new FilesError(404, "Folder not found");
  }
}

async function requireSpace(owner: string, extraBytes: number) {
  if ((await fileRepository.usedBytes(owner)) + extraBytes > USER_QUOTA_BYTES) {
    throw new FilesError(413, "Storage quota exceeded");
  }
}

interface FileDtoSource {
  _id: Types.ObjectId;
  fileName: string;
  mimeType: string;
  size: number;
  folder?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toFileDto(file: FileDtoSource) {
  const { _id, fileName, mimeType, size, folder, createdAt, updatedAt } = file;
  const type = fileTypeOf(mimeType);
  return {
    _id,
    fileName,
    type,
    mimeType,
    size,
    folder: folder ?? null,
    editable: isEditable(type) && size <= MAX_EDIT_BYTES,
    createdAt,
    updatedAt,
  };
}

const objectKeys = (
  files: { key: string; uploadKey?: string | null; status?: string }[],
): string[] => {
  const keys = files.flatMap((file) => {
    const values = [file.key];
    if (file.uploadKey) values.push(file.uploadKey);
    return values;
  });
  return [...new Set(keys)];
};

const deleteBestEffort = async (keys: string[]) => {
  try {
    await deleteObjects([...new Set(keys)]);
  } catch (error) {
    console.error("[files] failed to clean up storage objects", error);
  }
};

async function purgeUploadArtifacts(owner: string, now: Date) {
  const staleBefore = new Date(now.getTime() - STALE_PENDING_MS);
  const stale = await fileRepository.stalePending(owner, staleBefore);
  const claimed = [];
  for (const candidate of stale) {
    const file = await fileRepository.claimStalePending(owner, candidate._id, staleBefore);
    if (file) claimed.push(file);
  }
  if (claimed.length) {
    try {
      await deleteObjects(objectKeys(claimed));
      await fileRepository.deleteMany(
        owner,
        claimed.map((file) => file._id),
      );
    } catch (error) {
      await Promise.allSettled(
        claimed.map((file) => fileRepository.releaseCleanup(owner, file._id)),
      );
      throw error;
    }
  }

  const expired = await fileRepository.expiredUploadArtifacts(owner, now);
  if (!expired.length) return;

  const cancelled = expired.filter((file) => file.status === "cancelled");
  const ready = expired.filter((file) => file.status === "ready");
  await deleteObjects([
    ...new Set([
      ...objectKeys(cancelled),
      ...ready.flatMap((file) => (file.uploadKey ? [file.uploadKey] : [])),
    ]),
  ]);
  if (cancelled.length) {
    await fileRepository.deleteMany(
      owner,
      cancelled.map((file) => file._id),
    );
  }
  if (ready.length) {
    await fileRepository.clearUploadKeys(
      owner,
      ready.map((file) => file._id),
    );
  }
}

async function blankWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet("Sheet1");
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export const fileService = {
  async createUpload(
    owner: string,
    input: { fileName: string; mimeType: string; size: number; folder: string | null },
  ) {
    return withDriveLock(owner, async () => {
      await requireTargetFolder(owner, input.folder);
      const now = new Date();
      await purgeUploadArtifacts(owner, now);
      await requireSpace(owner, input.size);

      const key = newKey(owner);
      const uploadKey = newKey(owner);
      const uploadUrlExpiresAt = new Date(now.getTime() + UPLOAD_URL_TTL_MS);
      const uploadUrl = await presignUpload(uploadKey, input.mimeType, input.size);
      const file = await StoredFile.create({
        ...input,
        owner,
        key,
        uploadKey,
        uploadUrlExpiresAt,
      });
      return { fileId: file._id, uploadUrl };
    });
  },

  async completeUpload(owner: string, id: string) {
    return withDriveLock(owner, async () => {
      const file = await fileRepository.findOwned(owner, id);
      if (!file) throw new FilesError(404, "File not found");
      if (file.status === "ready") return toFileDto(file);
      if (file.status !== "pending") {
        if (file.status === "cancelled") await deleteBestEffort(objectKeys([file]));
        throw new FilesError(404, "File not found");
      }

      await requireTargetFolder(owner, file.folder ? String(file.folder) : null);
      const sourceKey = file.uploadKey ?? file.key;
      const object = await headObject(sourceKey);
      if (!object) throw new FilesError(409, "Upload has not finished");
      if (object.size !== file.size || object.mimeType !== file.mimeType) {
        await deleteObjects([sourceKey]);
        await fileRepository.markCancelled(
          owner,
          file._id,
          new Date(Date.now() + UPLOAD_URL_TTL_MS),
        );
        throw new FilesError(400, "Uploaded file does not match the request");
      }

      const destinationKey = newKey(owner);
      await copyObject(sourceKey, destinationKey, file.mimeType, object.etag);
      const updated = await fileRepository.markReady(owner, file._id, {
        key: destinationKey,
        size: object.size,
        ...(!file.uploadKey
          ? {
              uploadKey: sourceKey,
              uploadUrlExpiresAt: new Date(Date.now() + UPLOAD_URL_TTL_MS),
            }
          : {}),
      });
      if (!updated) {
        await deleteBestEffort([destinationKey]);
        throw new FilesError(409, "Upload is no longer pending");
      }

      // The signed URL still points at sourceKey until it expires. The ready record retains
      // uploadKey so any late replay is cleaned without changing the published key.
      await deleteBestEffort([sourceKey]);
      return toFileDto(updated);
    });
  },

  async cancelUpload(owner: string, id: string) {
    return withDriveLock(owner, async () => {
      const file = await fileRepository.findOwned(owner, id);
      if (!file) throw new FilesError(404, "File not found");
      if (file.status === "ready") {
        throw new FilesError(409, "Upload is already complete");
      }
      if (file.status === "deleting") return;

      const now = Date.now();
      const expiresAt =
        file.uploadUrlExpiresAt && file.uploadUrlExpiresAt.getTime() > now
          ? file.uploadUrlExpiresAt
          : new Date(now + UPLOAD_URL_TTL_MS);
      await fileRepository.markCancelled(owner, file._id, expiresAt);
      await deleteBestEffort(objectKeys([file]));
    });
  },

  async create(
    owner: string,
    input: {
      fileName: string;
      type: "md" | "txt" | "xlsx";
      content: string;
      folder: string | null;
    },
  ) {
    return withDriveLock(owner, async () => {
      const { type, folder } = input;
      await requireTargetFolder(owner, folder);

      const base = input.fileName.replace(/\.(md|txt|xlsx)$/i, "");
      const fileName = `${base}.${type}`;
      if (await fileRepository.findByName(owner, folder, fileName)) {
        throw new FilesError(409, "A file with this name already exists here");
      }

      const body = type === "xlsx" ? await blankWorkbook() : Buffer.from(input.content, "utf-8");
      await requireSpace(owner, body.length);

      const key = newKey(owner);
      await putObject(key, body, MIME[type]);
      try {
        const file = await StoredFile.create({
          owner,
          folder,
          fileName,
          mimeType: MIME[type],
          size: body.length,
          key,
          status: "ready",
        });
        return toFileDto(file);
      } catch (error) {
        await deleteBestEffort([key]);
        throw error;
      }
    });
  },

  async count(owner: string) {
    return { count: await fileRepository.countReady(owner) };
  },

  async list(owner: string, folder: string | null) {
    await requireTargetFolder(owner, folder);
    const files = await fileRepository.listReady(owner, folder);
    return { count: files.length, files: files.map(toFileDto) };
  },

  async get(owner: string, id: string) {
    return toFileDto(await requireFile(owner, id));
  },

  async readContent(owner: string, id: string) {
    const file = await requireFile(owner, id);
    const type = fileTypeOf(file.mimeType);
    const readable = isEditable(type) || type === "docx";
    if (!readable) throw new FilesError(415, "This file type has no text content");
    if (isEditable(type) && file.size > MAX_EDIT_BYTES) {
      throw new FilesError(413, "File is too large to open here. Download it instead");
    }

    const body = await getObject(file.key);
    const content =
      type === "docx"
        ? (await mammoth.extractRawText({ buffer: body })).value
        : body.toString("utf-8");
    return { file: toFileDto(file), content };
  },

  async edit(owner: string, id: string, content: string) {
    return withDriveLock(owner, async () => {
      const file = await requireFile(owner, id);
      if (!isEditable(fileTypeOf(file.mimeType))) {
        throw new FilesError(403, "This file type is not editable");
      }
      const body = Buffer.from(content, "utf-8");
      await requireSpace(owner, body.length - file.size);

      const key = newKey(owner);
      await putObject(key, body, file.mimeType);
      let updated;
      try {
        updated = await fileRepository.commitEdit(owner, file._id, file.key, key, body.length);
      } catch (error) {
        await deleteBestEffort([key]);
        throw error;
      }
      if (!updated) {
        await deleteBestEffort([key]);
        throw new FilesError(409, "File changed while saving, please retry");
      }
      await deleteBestEffort([file.key]);
      return toFileDto(updated);
    });
  },

  async move(owner: string, id: string, folderId: string | null) {
    return withDriveLock(owner, async () => {
      const file = await requireFile(owner, id);
      await requireTargetFolder(owner, folderId);
      file.folder = folderId ? new Types.ObjectId(folderId) : null;
      await file.save();
      return toFileDto(file);
    });
  },

  async rename(owner: string, id: string, requested: string) {
    return withDriveLock(owner, async () => {
      const file = await requireFile(owner, id);
      // Keep the original extension, as the web app does.
      const extension = /\.[^.]+$/.exec(file.fileName)?.[0] ?? "";
      const fileName = requested.toLowerCase().endsWith(extension.toLowerCase())
        ? requested
        : `${requested}${extension}`;
      if (fileName.length > 200) throw new FilesError(400, "File name is too long");
      file.fileName = fileName;
      await file.save();
      return toFileDto(file);
    });
  },

  async url(owner: string, id: string, mode: "view" | "download") {
    const file = await requireFile(owner, id);
    const type = fileTypeOf(file.mimeType);
    if (mode === "view" && type !== "pdf" && type !== "image") {
      throw new FilesError(400, "Cannot view this file type");
    }
    return { url: await presignGet(file.key, file.fileName, mode === "view") };
  },

  async remove(owner: string, id: string) {
    return withDriveLock(owner, async () => {
      const file = await requireFile(owner, id);
      await deleteObjects(objectKeys([file]));
      if (file.uploadKey) {
        const now = Date.now();
        const expiresAt =
          file.uploadUrlExpiresAt && file.uploadUrlExpiresAt.getTime() > now
            ? file.uploadUrlExpiresAt
            : new Date(now + UPLOAD_URL_TTL_MS);
        await fileRepository.markCancelled(owner, file._id, expiresAt);
      } else {
        await file.deleteOne();
      }
    });
  },
};
