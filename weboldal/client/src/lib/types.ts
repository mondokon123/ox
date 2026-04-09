export type Role = "ADMIN" | "PLAYER";

export type User = {
  id: string;
  username: string;
  elo: number;
  role: Role;
};

export type QueueState = {
  queueCount: number;
  inQueue: boolean;
  entry: { elo: number; joinedAt: string } | null;
};

export type MatchStatus = "QUEUED" | "LIVE" | "FINISHED";

export type MatchPlayer = {
  userId: string;
  username: string;
  eloBefore: number;
  eloAfter: number | null;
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
    A: MatchPlayer[];
    B: MatchPlayer[];
  };
};
