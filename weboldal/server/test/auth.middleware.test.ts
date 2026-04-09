import express from "express";
import request from "supertest";
import { Role } from "@prisma/client";

import { requireAuth, signAuthToken } from "../src/middleware/auth";
import { errorHandler, notFoundHandler } from "../src/middleware/error";

describe("auth middleware", () => {
  test("rejects requests without token", async () => {
    const app = express();

    app.get("/protected", requireAuth, (req, res) => {
      res.json({ user: req.user });
    });

    app.use(notFoundHandler);
    app.use(errorHandler);

    const res = await request(app).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  test("accepts valid bearer token", async () => {
    const app = express();

    app.get("/protected", requireAuth, (req, res) => {
      res.json({ user: req.user });
    });

    app.use(notFoundHandler);
    app.use(errorHandler);

    const token = signAuthToken({ id: "u1", username: "test", role: Role.PLAYER });

    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe("u1");
    expect(res.body.user.role).toBe("PLAYER");
  });
});
