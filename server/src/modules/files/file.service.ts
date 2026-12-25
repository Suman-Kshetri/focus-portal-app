import { randomUUID } from "node:crypto";
import ExcelJS from "exceljs";
import mammoth from "mammoth";
import { Types } from "mongoose";
import { FilesError } from "./files.errors.js";
import { StoredFile } from "./files.model.js";
import { fileRepository, folderRepository } from "./files.repository.js";
import { fileTypeOf, isEditable, MAX_EDIT_BYTES, MIME, USER_QUOTA_BYTES } from "./files.types.js";
import {
  deleteObjects,
  getObject,
  headObject,
  presignGet,
  presignUpload,
  putObject,
} from "../../lib/tigris.js";

const STALE_PENDING_MS = 60 * 60 * 1000;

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

export function toFileDto(file: Awaited<ReturnType<typeof requireFile>>) {
  const { _id, fileName, mimeType, size, folder, createdAt, updatedAt } = file;
  const type = fileTypeOf(mimeType);
  return {
    _id,
    fileName,
    type,
    mimeType,
    size,
    folder,
    editable: isEditable(type) && size <= MAX_EDIT_BYTES,
    createdAt,
    updatedAt,
  };
}

async function purgeStaleUploads(owner: string) {
  const stale = await fileRepository.stalePending(owner, new Date(Date.now() - STALE_PENDING_MS));
  if (!stale.length) return;
  await deleteObjects(stale.map((file) => file.key));
  await fileRepository.deleteMany(
    owner,
    stale.map((file) => file._id),
  );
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
    await requireTargetFolder(owner, input.folder);
    await purgeStaleUploads(owner);
    await requireSpace(owner, input.size);

    const key = newKey(owner);
    const uploadUrl = await presignUpload(key, input.mimeType, input.size);
    const file = await StoredFile.create({ ...input, owner, key });
    return { fileId: file._id, uploadUrl };
  },

  async completeUpload(owner: string, id: string) {
    const file = await fileRepository.findOwned(owner, id);
    if (!file) throw new FilesError(404, "File not found");
    if (file.status === "ready") return toFileDto(file);

    const object = await headObject(file.key);
    if (!object) throw new FilesError(409, "Upload has not finished");
    if (object.size !== file.size || object.mimeType !== file.mimeType) {
      await deleteObjects([file.key]);
      await file.deleteOne();
      throw new FilesError(400, "Uploaded file does not match the request");
    }
    file.status = "ready";
    await file.save();
    return toFileDto(file);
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
    const file = await requireFile(owner, id);
    if (!isEditable(fileTypeOf(file.mimeType))) {
      throw new FilesError(403, "This file type is not editable");
    }
    const body = Buffer.from(content, "utf-8");
    await requireSpace(owner, body.length - file.size);
    await putObject(file.key, body, file.mimeType);
    file.size = body.length;
    await file.save();
    return toFileDto(file);
  },

  async move(owner: string, id: string, folderId: string | null) {
    const file = await requireFile(owner, id);
    await requireTargetFolder(owner, folderId);
    file.folder = folderId ? new Types.ObjectId(folderId) : null;
    await file.save();
    return toFileDto(file);
  },

  async rename(owner: string, id: string, requested: string) {
    const file = await requireFile(owner, id);
    // Keep the original extension, as the web app does.
    const extension = /\.[^.]+$/.exec(file.fileName)?.[0] ?? "";
    file.fileName = requested.toLowerCase().endsWith(extension.toLowerCase())
      ? requested
      : `${requested}${extension}`;
    await file.save();
    return toFileDto(file);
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
    const file = await requireFile(owner, id);
    await deleteObjects([file.key]);
    await file.deleteOne();
  },
};
