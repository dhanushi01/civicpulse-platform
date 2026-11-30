import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User } from "../models/User";

let socketServer: Server | undefined;

export function configureSocket(server: Server) {
  socketServer = server;
  server.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (typeof token !== "string") {
      next(new Error("Authentication required."));
      return;
    }
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
    } catch {
      next(new Error("Invalid or expired access token."));
      return;
    }
    if (payload.type !== "access" || typeof payload.sub !== "string") {
      next(new Error("Invalid access token."));
      return;
    }
    try {
      const user = await User.findById(payload.sub).select("status");
      if (!user || user.status !== "active") {
        next(new Error("Account is unavailable."));
        return;
      }
      socket.data.userId = payload.sub;
      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error("Unable to authenticate socket connection."));
    }
  });
  server.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  socketServer?.to(`user:${userId}`).emit(event, payload);
}
