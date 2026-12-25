import { z } from "zod";
import { MAX_EDIT_BYTES, MAX_FILE_BYTES, MIME } from "./files.types.js";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

/** "root", null or missing all mean the top level. */
const location = z
  .union([objectId, z.literal("root"), z.null()])
  .optional()
  .transform((value) => (value && value !== "root" ? value : null));

const name = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(max)
    .regex(/^[^/\\\u0000-\u001f]+$/, "Name cannot contain slashes or control characters");

export const folderIdParam = location;
export const createFolderBody = z.object({ folderName: name(100), parentFolder: location });
export const renameFolderBody = z.object({ folderName: name(100) });
export const moveFolderBody = z.object({ newParentId: location });

export const uploadUrlBody = z.object({
  fileName: name(200),
  mimeType: z.enum(Object.values(MIME), { message: "This file type is not supported" }),
  size: z
    .number()
    .int()
    .positive("The file is empty")
    .max(MAX_FILE_BYTES, "The file is larger than 10 MB"),
  folder: location,
});

const content = z
  .string()
  .refine((text) => Buffer.byteLength(text) <= MAX_EDIT_BYTES, "Content is too large to edit");

export const createFileBody = z.object({
  fileName: name(190),
  type: z.enum(["md", "txt", "xlsx"]),
  content: content.default(""),
  folder: location,
});
export const editFileBody = z.object({ content });
export const moveFileBody = z.object({ folderId: location });
export const renameFileBody = z.object({ fileName: name(200) });
