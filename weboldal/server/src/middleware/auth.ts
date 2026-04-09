import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { Role } from "@prisma/client";

import { env } from "../config/env";
import { HttpError } from "../utils/httpError";

export type AuthUser = {
  id: string;
  username: string;
  role: Role;
};

function parseBearerToken(headerValue?: string): string | null {
  if (!headerValue) return null;
  const [scheme, token] = headerValue.split(" ");
  if (!scheme || !token) return null;
  if (scheme.toLowerCase() !== "bearer") return null;
  return token.trim();
}

export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    {
      username: user.username,
      role: user.role
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: "7d"
    }
  );
}

export function verifyAuthToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload &
      Partial<Pick<AuthUser, "username" | "role"> >;

    if (!decoded.sub || typeof decoded.sub !== "string") {
      throw new HttpError(401, "Invalid token", "UNAUTHORIZED");
    }

    const role = decoded.role;
    if (role !== Role.ADMIN && role !== Role.PLAYER) {
      throw new HttpError(401, "Invalid token", "UNAUTHORIZED");
    }

    return {
      id: decoded.sub,
      username: decoded.username ?? "",
      role
    };
  } catch {
    throw new HttpError(401, "Invalid auth token", "UNAUTHORIZED");
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const headerToken = parseBearerToken(req.header("authorization"));
  const token = headerToken ?? null;

  if (!token) {
    next(new HttpError(401, "Missing auth token", "UNAUTHORIZED"));
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (err) {
    next(err);
  }
};

export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new HttpError(401, "Missing auth token", "UNAUTHORIZED"));
      return;
    }

    if (req.user.role !== role) {
      next(new HttpError(403, "Forbidden", "FORBIDDEN"));
      return;
    }

    next();
  };
}

export function getTokenFromSocketHandshake(input: {
  authToken?: unknown;
  authorizationHeader?: unknown;
}): string | null {
  const direct = typeof input.authToken === "string" ? input.authToken.trim() : "";
  if (direct) return direct;

  const header = typeof input.authorizationHeader === "string" ? input.authorizationHeader : undefined;
  return parseBearerToken(header);
}
