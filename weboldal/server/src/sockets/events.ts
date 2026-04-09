export const SOCKET_EVENTS = {
  QUEUE_UPDATE: "QUEUE_UPDATE",
  MATCH_FOUND: "MATCH_FOUND",
  MATCH_UPDATE: "MATCH_UPDATE",
  MATCH_END: "MATCH_END"
} as const;

export const userRoom = (userId: string) => `user:${userId}`;
export const matchRoom = (matchId: string) => `match:${matchId}`;
