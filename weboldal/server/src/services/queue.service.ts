import { prisma } from "../db/prisma";
import { HttpError } from "../utils/httpError";

export async function getQueueCount() {
  return prisma.queueEntry.count();
}

export async function getQueueState(userId: string) {
  const [queueCount, myEntry] = await Promise.all([
    prisma.queueEntry.count(),
    prisma.queueEntry.findUnique({ where: { userId } })
  ]);

  return {
    queueCount,
    inQueue: Boolean(myEntry),
    entry: myEntry
      ? {
          elo: myEntry.elo,
          joinedAt: myEntry.joinedAt
        }
      : null
  };
}

export async function joinQueue(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, "Invalid user", "UNAUTHORIZED");

  const existing = await prisma.queueEntry.findUnique({ where: { userId } });
  if (existing) return existing;

  return prisma.queueEntry.create({
    data: {
      userId,
      elo: user.elo
    }
  });
}

export async function leaveQueue(userId: string) {
  await prisma.queueEntry.deleteMany({ where: { userId } });
}
