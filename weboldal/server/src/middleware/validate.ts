import type { RequestHandler } from "express";
import { ZodError, type ZodTypeAny } from "zod";

import { HttpError } from "../utils/httpError";

type Schemas = {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
};

export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        next(new HttpError(400, "Validation error", "VALIDATION_ERROR", err.flatten()));
        return;
      }
      next(err);
    }
  };
}
