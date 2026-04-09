import type { Server } from "socket.io";
import { Router } from "express";

import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { SOCKET_EVENTS } from "../sockets/events";

import * as queueService from "../services/queue.service";
import * as matchmakingService from "../services/matchmaking.service";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const state = await queueService.getQueueState(req.user!.id);
    res.json(state);
  })
);

router.post(
  "/join",
  requireAuth,
  asyncHandler(async (req, res) => {
    await queueService.joinQueue(req.user!.id);

    const io = req.app.get("io") as Server | undefined;
    const match = await matchmakingService.tryCreateMatch(io);

    const queueCount = await queueService.getQueueCount();
    if (io) io.emit(SOCKET_EVENTS.QUEUE_UPDATE, { queueCount });

    res.json({
      queued: !match,
      matchFound: Boolean(match),
      matchId: match?.id ?? null,
      queueCount
    });
  })
);

router.post(
  "/leave",
  requireAuth,
  asyncHandler(async (req, res) => {
    await queueService.leaveQueue(req.user!.id);

    const io = req.app.get("io") as Server | undefined;
    const queueCount = await queueService.getQueueCount();
    if (io) io.emit(SOCKET_EVENTS.QUEUE_UPDATE, { queueCount });

    res.json({ left: true, queueCount });
  })
);

export default router;
