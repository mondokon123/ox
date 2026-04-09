import "dotenv/config";

import { createServer } from "http";

import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./db/prisma";
import { createSocketServer } from "./sockets/socket";

async function main() {
  await prisma.$connect();

  const app = createApp();
  const httpServer = createServer(app);
  const io = createSocketServer(httpServer);

  app.set("io", io);

  httpServer.listen(env.PORT, () => {
    console.log(`[server] listening on :${env.PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
