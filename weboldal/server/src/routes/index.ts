import { Router } from "express";

import authRoutes from "./auth.routes";
import healthRoutes from "./health.routes";
import matchesRoutes from "./matches.routes";
import queueRoutes from "./queue.routes";
import usersRoutes from "./users.routes";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/queue", queueRoutes);
router.use("/matches", matchesRoutes);

export default router;
