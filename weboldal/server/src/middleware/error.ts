import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";

import { HttpError, isHttpError } from "../utils/httpError";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, `Not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: "Resource already exists",
          details: err.meta
        }
      });
      return;
    }
  }

  const status = isHttpError(err) ? err.status : 500;
  const code = isHttpError(err) ? err.code : "INTERNAL_ERROR";
  const message = err instanceof Error ? err.message : "Internal server error";
  const details = isHttpError(err) ? err.details : undefined;

  if (process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  res.status(status).json({
    error: {
      code,
      message,
      details
    }
  });
};
