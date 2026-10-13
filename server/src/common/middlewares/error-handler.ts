import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { ApiError } from "../errors/api-error.js";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown[] = [];

  if (err instanceof ApiError) {
    // errors you throw yourself: throw new ApiError(404, 'User not found')
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    // schema.parse(req.body) failed
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
  } else if (err?.code === 11000) {
    // MongoDB unique index violated (duplicate email, clerkId, etc.)
    statusCode = 409;
    message = "Already exists";
  } else if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    statusCode = err.status;
    message = "Invalid request body";
  } else {
    // anything else is a bug: log it, don't show details to the client
    console.error(err);
  }

  res.status(statusCode).json({
    statusCode,
    success: false,
    message,
    data: null,
    errors,
  });
};
