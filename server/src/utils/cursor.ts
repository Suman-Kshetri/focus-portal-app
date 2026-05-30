import { Types } from "mongoose";
import { ApiError } from "../common/errors/api-error.js";

const OBJECT_ID = /^[a-f\d]{24}$/i;
const invalidCursor = () => new ApiError(400, "Invalid cursor");

export interface KeysetCursor {
  value: Date | number;
  id: Types.ObjectId;
}

/** Opaque, URL-safe cursor: base64url({ v: sortValue, id }). Clients must not parse it. */
export const encodeKeyset = (value: Date | number, id: Types.ObjectId | string): string =>
  Buffer.from(
    JSON.stringify({
      v: value instanceof Date ? value.toISOString() : value,
      id: id.toString(),
    }),
  ).toString("base64url");

export const decodeKeyset = (cursor: string, kind: "date" | "number"): KeysetCursor => {
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    throw invalidCursor();
  }
  if (!raw || typeof raw !== "object") throw invalidCursor();

  const { v, id } = raw as { v?: unknown; id?: unknown };
  if (typeof id !== "string" || !OBJECT_ID.test(id)) throw invalidCursor();

  if (kind === "date") {
    if (typeof v !== "string") throw invalidCursor();
    const date = new Date(v);
    if (Number.isNaN(date.getTime())) throw invalidCursor();
    return { value: date, id: new Types.ObjectId(id) };
  }

  if (typeof v !== "number" || !Number.isFinite(v)) throw invalidCursor();
  return { value: v, id: new Types.ObjectId(id) };
};

export const keysetFilter = (
  field: string,
  cursor: KeysetCursor,
  idOrder: "desc" | "asc",
): Record<string, unknown> => ({
  $or: [
    { [field]: { $lt: cursor.value } },
    {
      [field]: cursor.value,
      _id: { [idOrder === "desc" ? "$lt" : "$gt"]: cursor.id },
    },
  ],
});
