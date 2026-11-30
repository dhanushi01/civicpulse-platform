import { createServer } from "node:http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { app } from "./app";
import { env } from "./config/env";
import { configureSocket } from "./realtime/socket";

async function start() {
  await mongoose.connect(env.MONGODB_URI);
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN, credentials: true }
  });
  configureSocket(io);
  httpServer.listen(env.PORT, () => {
    console.log(JSON.stringify({ level: "info", message: "CivicPulse API listening", port: env.PORT }));
  });

  const shutdown = async () => {
    io.close();
    await mongoose.disconnect();
    httpServer.close(() => process.exit(0));
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

start().catch((error: unknown) => {
  console.error(JSON.stringify({
    level: "error",
    message: "Backend startup failed",
    error: error instanceof Error ? error.message : "Unknown startup error"
  }));
  process.exitCode = 1;
});
