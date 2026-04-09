import { MatchStatus, Role, Team, type Match, type MatchParticipant, type User } from "@prisma/client";

import type { AuthUser } from "../middleware/auth";

import { prisma } from "../db/prisma";
import { HttpError } from "../utils/httpError";
import { calculateTeamDeltas, toMatchScore } from "./elo.service";

export type MatchWithParticipants = Match & {
  participants: Array<
    MatchParticipant & {
      user: Pick<User, "id" | "username" | "elo" | "role">;
    }
  >;
};

export type MatchDto = {
  id: string;
  status: MatchStatus;
  teamAScore: number;
  teamBScore: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  teams: {
    A: Array<{ userId: string; username: string; eloBefore: number; eloAfter: number | null }>;
    B: Array<{ userId: string; username: string; eloBefore: number; eloAfter: number | null }>;
  };
};

export function toMatchDto(match: MatchWithParticipants): MatchDto {
  const teamA = match.participants
    .filter((p) => p.team === Team.A)
    .map((p) => ({
      userId: p.userId,
      username: p.user.username,
      eloBefore: p.eloBefore,
      eloAfter: p.eloAfter ?? null
    }));

  const teamB = match.participants
    .filter((p) => p.team === Team.B)
    .map((p) => ({
      userId: p.userId,
      username: p.user.username,
      eloBefore: p.eloBefore,
      eloAfter: p.eloAfter ?? null
    }));

  return {
    id: match.id,
    status: match.status,
    teamAScore: match.teamAScore,
    teamBScore: match.teamBScore,
    createdAt: match.createdAt.toISOString(),
    startedAt: match.startedAt ? match.startedAt.toISOString() : null,
    finishedAt: match.finishedAt ? match.finishedAt.toISOString() : null,
    teams: {
      A: teamA,
      B: teamB
    }
  };
}

function canMutateMatch(user: AuthUser, match: MatchWithParticipants) {
  if (user.role === Role.ADMIN) return true;
  return match.participants.some((p) => p.userId === user.id);
}

const matchInclude = {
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
    orderBy: [{ team: "asc" as const }, { userId: "asc" as const }]
  }
};

export async function getMatch(matchId: string): Promise<MatchWithParticipants> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: matchInclude
  });

  if (!match) throw new HttpError(404, "Match not found", "NOT_FOUND");
  return match;
}

export async function getActiveMatchForUser(userId: string): Promise<MatchWithParticipants | null> {
  return prisma.match.findFirst({
    where: {
      status: { in: [MatchStatus.QUEUED, MatchStatus.LIVE] },
      participants: {
        some: { userId }
      }
    },
    include: matchInclude,
    orderBy: { createdAt: "desc" }
  });
}

export async function startMatch(matchId: string, user: AuthUser): Promise<MatchWithParticipants> {
  const match = await getMatch(matchId);

  if (!canMutateMatch(user, match)) {
    throw new HttpError(403, "Forbidden", "FORBIDDEN");
  }

  if (match.status !== MatchStatus.QUEUED) {
    throw new HttpError(400, "Match is not queued", "INVALID_STATE");
  }

  return prisma.match.update({
    where: { id: matchId },
    data: {
      status: MatchStatus.LIVE,
      startedAt: new Date()
    },
    include: matchInclude
  });
}

export async function updateScore(
  matchId: string,
  user: AuthUser,
  input: { teamAScore: number; teamBScore: number }
): Promise<MatchWithParticipants> {
  const match = await getMatch(matchId);

  if (!canMutateMatch(user, match)) {
    throw new HttpError(403, "Forbidden", "FORBIDDEN");
  }

  if (match.status === MatchStatus.FINISHED) {
    throw new HttpError(400, "Match is finished", "INVALID_STATE");
  }

  return prisma.match.update({
    where: { id: matchId },
    data: {
      teamAScore: input.teamAScore,
      teamBScore: input.teamBScore
    },
    include: matchInclude
  });
}

export async function finishMatch(
  matchId: string,
  user: AuthUser,
  input: { teamAScore: number; teamBScore: number }
): Promise<{ match: MatchWithParticipants; eloDelta: { teamA: number; teamB: number; expectedA: number } }> {
  return prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });

    if (!match) throw new HttpError(404, "Match not found", "NOT_FOUND");
    if (!canMutateMatch(user, match)) throw new HttpError(403, "Forbidden", "FORBIDDEN");
    if (match.status !== MatchStatus.LIVE) throw new HttpError(400, "Match is not live", "INVALID_STATE");

    const teamAPlayers = match.participants.filter((p) => p.team === Team.A);
    const teamBPlayers = match.participants.filter((p) => p.team === Team.B);

    if (!teamAPlayers.length || !teamBPlayers.length) {
      throw new HttpError(400, "Invalid teams", "INVALID_STATE");
    }

    const teamAAvg = teamAPlayers.reduce((sum, p) => sum + p.eloBefore, 0) / teamAPlayers.length;
    const teamBAvg = teamBPlayers.reduce((sum, p) => sum + p.eloBefore, 0) / teamBPlayers.length;

    const teamAScore = toMatchScore(input.teamAScore, input.teamBScore);
    const { deltaA, deltaB, expectedA } = calculateTeamDeltas({ teamAAvg, teamBAvg, teamAScore });
    const deltaAInt = Math.round(deltaA);
    const deltaBInt = Math.round(deltaB);

    for (const participant of match.participants) {
      const delta = participant.team === Team.A ? deltaAInt : deltaBInt;
      const newElo = participant.eloBefore + delta;

      await tx.user.update({
        where: { id: participant.userId },
        data: { elo: newElo }
      });

      await tx.matchParticipant.update({
        where: { id: participant.id },
        data: { eloAfter: newElo }
      });
    }

    const updatedMatch = await tx.match.update({
      where: { id: matchId },
      data: {
        status: MatchStatus.FINISHED,
        teamAScore: input.teamAScore,
        teamBScore: input.teamBScore,
        finishedAt: new Date()
      },
      include: matchInclude
    });

    return {
      match: updatedMatch,
      eloDelta: { teamA: deltaAInt, teamB: deltaBInt, expectedA }
    };
  });
}
