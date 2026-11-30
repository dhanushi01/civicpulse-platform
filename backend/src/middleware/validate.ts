import { RequestHandler } from "express";
import { z } from "zod";

export const validateBody = (schema: z.ZodTypeAny): RequestHandler => (request, _response, next) => {
  const result = schema.safeParse(request.body);
  if (!result.success) {
    next(result.error);
    return;
  }
  request.body = result.data;
  next();
};

export const validateQuery = (schema: z.ZodTypeAny): RequestHandler => (request, _response, next) => {
  const result = schema.safeParse(request.query);
  if (!result.success) {
    next(result.error);
    return;
  }
  request.validatedQuery = result.data as Record<string, unknown>;
  next();
};

export function getValidatedQuery<T extends z.ZodTypeAny>(request: import("express").Request, schema: T): z.infer<T> {
  return schema.parse(request.validatedQuery ?? request.query);
}

export const validateParams = (schema: z.ZodTypeAny): RequestHandler => (request, _response, next) => {
  const result = schema.safeParse(request.params);
  if (!result.success) {
    next(result.error);
    return;
  }
  request.params = result.data as typeof request.params;
  next();
};
