import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useNavigate } from "react-router-dom";

import type { MatchDto } from "../lib/types";
import { useAuth } from "./AuthContext";

type SocketContextValue = {
  connected: boolean;
  queueCount: number | null;
  matches: Record<string, MatchDto>;
};

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const navigate = useNavigate();

  const socketRef = useRef<Socket | null>(null);

  const [connected, setConnected] = useState(false);
  const [queueCount, setQueueCount] = useState<number | null>(null);
  const [matches, setMatches] = useState<Record<string, MatchDto>>({});

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      setQueueCount(null);
      setMatches({});
      return;
    }

    const socket = io({
      auth: { token }
    });

    socketRef.current = socket;

    const upsertMatch = (match: MatchDto) => {
      setMatches((prev) => ({ ...prev, [match.id]: match }));
    };

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("QUEUE_UPDATE", (payload: { queueCount: number }) => {
      setQueueCount(payload.queueCount);
    });

    socket.on("MATCH_FOUND", (payload: { match: MatchDto }) => {
      upsertMatch(payload.match);
      navigate(`/match/${payload.match.id}`);
    });

    socket.on("MATCH_UPDATE", (payload: { match: MatchDto }) => {
      upsertMatch(payload.match);
    });

    socket.on("MATCH_END", (payload: { match: MatchDto }) => {
      upsertMatch(payload.match);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, navigate]);

  const value = useMemo<SocketContextValue>(
    () => ({
      connected,
      queueCount,
      matches
    }),
    [connected, queueCount, matches]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
