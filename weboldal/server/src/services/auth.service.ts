import bcrypt from "bcryptjs";
import { Role, type User } from "@prisma/client";

import { prisma } from "../db/prisma";
import { signAuthToken } from "../middleware/auth";
import { HttpError } from "../utils/httpError";

export type PublicUser = Pick<User, "id" | "username" | "elo" | "role">;

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    username: user.username,
    elo: user.elo,
    role: user.role
  };
}

export async function register(input: { username: string; password: string }) {
  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      username: input.username,
      passwordHash,
      role: Role.PLAYER
    }
  });

  const token = signAuthToken({ id: user.id, username: user.username, role: user.role });
  return { user: toPublicUser(user), token };
}

export async function login(input: { username: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { username: input.username } });
  if (!user) throw new HttpError(401, "Invalid credentials", "UNAUTHORIZED");

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid credentials", "UNAUTHORIZED");

  const token = signAuthToken({ id: user.id, username: user.username, role: user.role });
  return { user: toPublicUser(user), token };
}

export async function me(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      elo: true,
      role: true
    }
  });

  if (!user) throw new HttpError(401, "Invalid token", "UNAUTHORIZED");
  return user;
}
