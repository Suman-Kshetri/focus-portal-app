import type { Request } from "express";
import { z } from "zod";
import { ApiError } from "../common/errors/api-error.js";
import type { Viewer } from "../types/question.types.js";

export const validate = <S extends z.ZodType>(schema: S, data: unknown): z.output<S> => {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(
      400,
      "Validation failed",
      result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }
  return result.data;
};

export const getViewer = (req: Request): Viewer => {
  if (!req.viewer) throw new ApiError(401, "Unauthorized");
  return req.viewer;
};
export const getUploadedFiles = (req: Request): Express.Multer.File[] =>
  (req.files as Express.Multer.File[] | undefined) ?? [];
