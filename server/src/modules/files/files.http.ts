import type { ErrorRequestHandler, Request, Response } from "express";
import { ZodError } from "zod";
import { FilesError } from "./files.errors.js";
import { objectId } from "./files.validation.js";

export function getUserId(req: Request): string {
  const userId = (req as Request & { user?: { _id?: unknown } }).user?._id;
  if (!userId) throw new FilesError(401, "Unauthorized");
  return String(userId);
}

export const getParamId = (req: Request, param = "id") => objectId.parse(req.params[param]);

export const ok = (res: Response, data: unknown, status = 200) =>
  void res.status(status).json({ success: true, data });

export const filesErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  const fail = (status: number, message: string) =>
    void res.status(status).json({ success: false, message });

  if (error instanceof ZodError) return fail(400, error.issues[0]?.message ?? "Invalid input");
  if (error instanceof FilesError) return fail(error.status, error.message);
  if ((error as { code?: number }).code === 11000) {
    return fail(409, "A folder with this name already exists here");
  }
  next(error);
};
