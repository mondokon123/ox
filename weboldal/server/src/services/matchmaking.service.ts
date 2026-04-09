import type { Server } from "socket.io";
import { MatchStatus, Team } from "@prisma/client";

import { prisma } from "../db/prisma";
import { SOCKET_EVENTS, userRoom } from "../sockets/events";

import { toMatchDto } from "./matches.service";

export const MATCH_SIZE = 10;
export const TEAM_SIZE = 5;

type Player = {
  queueEntryId: string;
  userId: string;
  elo: number;
};

function balanceTeams(players: Player[]) {
  const sorted = [...players].sort((a, b) => b.elo - a.elo);

  const teamA: Player[] = [];
  const teamB: Player[] = [];
  let sumA = 0;
  let sumB = 0;

  for (const player of sorted) {
    const canPickA = teamA.length < TEAM_SIZE;
    const canPickB = teamB.length < TEAM_SIZE;

    if (!canPickA && !canPickB) break;

    const pickA = canPickA && (!canPickB || sumA <= sumB);

    if (pickA) {
      teamA.push(player);
      sumA += player.elo;
    } else {
      teamB.push(player);
      sumB += player.elo;
    }
  }

  return { teamA, teamB };
}

export async function tryCreateMatch(io?: Server) {
  const entries = await prisma.queueEntry.findMany({
    orderBy: [{ elo: "asc" }, { joinedAt: "asc" }]
  });

  if (entries.length < MATCH_SIZE) return null;

  let bestStart = 0;
  let bestRange = Number.POSITIVE_INFINITY;

  for (let i = 0; i <= entries.length - MATCH_SIZE; i++) {
    const range = entries[i + MATCH_SIZE - 1].elo - entries[i].elo;
    if (range < bestRange) {
      bestRange = range;
      bestStart = i;
    }
  }

  const selected = entries.slice(bestStart, bestStart + MATCH_SIZE);
  const players: Player[] = selected.map((e) => ({
    queueEntryId: e.id,
    userId: e.userId,
    elo: e.elo
  }));

  const { teamA, teamB } = balanceTeams(players);
  if (teamA.length !== TEAM_SIZE || teamB.length !== TEAM_SIZE) return null;

  const activeSeason = await prisma.season.findFirst({ where: { isActive: true }, select: { id: true } });

  const match = await prisma.$transaction(async (tx) => {
    const deleted = await tx.queueEntry.deleteMany({
      where: { id: { in: selected.map((s) => s.id) } }
    });

    if (deleted.count !== MATCH_SIZE) return null;

    return tx.match.create({
      data: {
        status: MatchStatus.QUEUED,
        seasonId: activeSeason?.id,
        participants: {
          create: [
            ...teamA.map((p) => ({
              userId: p.userId,
              team: Team.A,
              eloBefore: p.elo
            })),
            ...teamB.map((p) => ({
              userId: p.userId,
              team: Team.B,
              eloBefore: p.elo
            }))
          ]
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                elo: true,
                role: true
              }
            }
          },
          orderBy: [{ team: "asc" }, { userId: "asc" }]
        }
      }
    });
  });

  if (!match) return null;

  if (io) {
    const payload = { match: toMatchDto(match) };

    for (const participant of match.participants) {
      io.to(userRoom(participant.userId)).emit(SOCKET_EVENTS.MATCH_FOUND, payload);
    }
  }

  return match;
}
