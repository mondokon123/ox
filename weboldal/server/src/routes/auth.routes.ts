import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";
import * as authService from "../services/auth.service";

const router = Router();

const credentialsSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "username must be alphanumeric/underscore"),
  password: z.string().min(8).max(72)
});

router.post(
  "/register",
  validate({ body: credentialsSchema }),
  asyncHandler(async (req, res) => {
    const { user, token } = await authService.register(req.body);
    res.status(201).json({ user, token });
  })
);

router.post(
  "/login",
  validate({ body: credentialsSchema }),
  asyncHandler(async (req, res) => {
    const { user, token } = await authService.login(req.body);
    res.json({ user, token });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await authService.me(req.user!.id);
    res.json({ user });
  })
);

export default router;
