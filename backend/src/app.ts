import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import mongoose from "mongoose";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { apiRouter } from "./routes";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

app.get("/healthz", (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});

const openApiSpec = {
  openapi: "3.0.3",
  info: { title: "CivicPulse API", version: "1.0.0" },
  servers: [{ url: env.API_BASE_URL }],
  paths: {
    "/auth/register": { post: { summary: "Register a citizen account" } },
    "/auth/login": { post: { summary: "Authenticate and receive an access token" } },
    "/auth/refresh": { post: { summary: "Rotate the refresh token" } },
    "/reports": {
      get: { summary: "List reports visible to the authenticated user" },
      post: { summary: "Submit an infrastructure report" }
    },
    "/reports/{reportId}": {
      get: { summary: "Get a report" },
      patch: { summary: "Edit an eligible citizen report" }
    },
    "/departments": { get: { summary: "List municipal departments" } },
    "/analytics/dashboard": { get: { summary: "Get administrative report analytics" } }
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    }
  }
};
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use(apiRouter);
app.use((_request, response) => {
  response.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found." } });
});
app.use(errorHandler);
