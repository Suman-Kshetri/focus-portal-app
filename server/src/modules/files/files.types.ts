export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const USER_QUOTA_BYTES = 100 * 1024 * 1024;
/** Stays under the default 100kb limit of express.json(), even after JSON escaping. */
export const MAX_EDIT_BYTES = 80 * 1024;

export const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  md: "text/markdown",
  txt: "text/plain",
  png: "image/png",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
} as const;

export type FileType = "pdf" | "docx" | "xlsx" | "md" | "txt" | "image";

export function fileTypeOf(mimeType: string): FileType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType === MIME.pdf) return "pdf";
  if (mimeType === MIME.docx) return "docx";
  if (mimeType === MIME.xlsx) return "xlsx";
  if (mimeType === MIME.md) return "md";
  return "txt";
}

export const isEditable = (type: FileType) => type === "md" || type === "txt";
