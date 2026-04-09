import type { Server as HttpServer } from "http";
import { Server } from "socket.io";

import { corsOrigins } from "../config/env";
import { getTokenFromSocketHandshake, verifyAuthToken } from "../middleware/auth";

import { userRoom } from "./events";

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigins === "*" ? true : corsOrigins,
      credentials: true
    }
  });

  io.use((socket, next) => {
    const token = getTokenFromSocketHandshake({
      authToken: socket.handshake.auth?.token,
      authorizationHeader: socket.handshake.headers.authorization
    });

    if (!token) {
      next(new Error("Missing token"));
      return;
    }

    try {
      const user = verifyAuthToken(token);
      socket.data.user = user;
      socket.join(userRoom(user.id));
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as { id: string } | undefined;
    if (user?.id) socket.join(userRoom(user.id));
  });

  return io;
}
