import { Router } from "express";

import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.get(
  "/leaderboard",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        elo: true
      },
      orderBy: { elo: "desc" },
      take: 100
    });

    res.json({ users });
  })
);

export default router;
