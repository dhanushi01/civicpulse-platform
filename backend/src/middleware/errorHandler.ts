import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { ApiError } from "../errors/ApiError";
import { env } from "../config/env";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Request validation failed.", details: error.flatten() }
    });
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      error: { code: "REQUEST_ERROR", message: error.message, ...(error.details ? { details: error.details } : {}) }
    });
    return;
  }

  if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
    response.status(409).json({
      error: { code: "DUPLICATE_RESOURCE", message: "A record with the supplied value already exists." }
    });
    return;
  }

  const status = typeof error === "object" && error !== null && "name" in error &&
    error.name === "ValidationError" ? 400 : 500;
  console.error(JSON.stringify({
    level: "error",
    message: error instanceof Error ? error.message : "Unhandled request error",
    ...(env.NODE_ENV === "development" && error instanceof Error ? { stack: error.stack } : {})
  }));
  response.status(status).json({
    error: {
      code: status === 400 ? "INVALID_DATA" : "INTERNAL_ERROR",
      message: status === 400 ? "The supplied data is invalid." : "An unexpected error occurred."
    }
  });
};
