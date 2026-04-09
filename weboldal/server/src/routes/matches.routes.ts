import type { Server } from "socket.io";
import { Role } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { SOCKET_EVENTS, userRoom } from "../sockets/events";
import { asyncHandler } from "../utils/asyncHandler";
import { HttpError } from "../utils/httpError";

import * as matchesService from "../services/matches.service";

const router = Router();

const scoreSchema = z.object({
  teamAScore: z.coerce.number().int().nonnegative(),
  teamBScore: z.coerce.number().int().nonnegative()
});

function ensureMatchAccess(user: { id: string; role: Role }, match: matchesService.MatchWithParticipants) {
  if (user.role === Role.ADMIN) return;
  if (!match.participants.some((p) => p.userId === user.id)) {
    throw new HttpError(403, "Forbidden", "FORBIDDEN");
  }
}

function emitToParticipants(io: Server | undefined, match: matchesService.MatchWithParticipants, event: string, payload: unknown) {
  if (!io) return;

  const userIds = [...new Set(match.participants.map((p) => p.userId))];
  for (const userId of userIds) {
    io.to(userRoom(userId)).emit(event, payload);
  }
}

router.get(
  "/my/active",
  requireAuth,
  asyncHandler(async (req, res) => {
    const match = await matchesService.getActiveMatchForUser(req.user!.id);
    res.json({ match: match ? matchesService.toMatchDto(match) : null });
  })
);

router.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const match = await matchesService.getMatch(req.params.id);
    ensureMatchAccess(req.user!, match);
    res.json({ match: matchesService.toMatchDto(match) });
  })
);

router.post(
  "/:id/start",
  requireAuth,
  asyncHandler(async (req, res) => {
    const match = await matchesService.startMatch(req.params.id, req.user!);

    const io = req.app.get("io") as Server | undefined;
    emitToParticipants(io, match, SOCKET_EVENTS.MATCH_UPDATE, { match: matchesService.toMatchDto(match) });

    res.json({ match: matchesService.toMatchDto(match) });
  })
);

router.patch(
  "/:id/score",
  requireAuth,
  validate({ body: scoreSchema }),
  asyncHandler(async (req, res) => {
    const match = await matchesService.updateScore(req.params.id, req.user!, req.body);

    const io = req.app.get("io") as Server | undefined;
    emitToParticipants(io, match, SOCKET_EVENTS.MATCH_UPDATE, { match: matchesService.toMatchDto(match) });

    res.json({ match: matchesService.toMatchDto(match) });
  })
);

router.post(
  "/:id/finish",
  requireAuth,
  validate({ body: scoreSchema }),
  asyncHandler(async (req, res) => {
    const { match, eloDelta } = await matchesService.finishMatch(req.params.id, req.user!, req.body);

    const io = req.app.get("io") as Server | undefined;
    emitToParticipants(io, match, SOCKET_EVENTS.MATCH_END, {
      match: matchesService.toMatchDto(match),
      eloDelta
    });

    res.json({ match: matchesService.toMatchDto(match), eloDelta });
  })
);

export default router;
