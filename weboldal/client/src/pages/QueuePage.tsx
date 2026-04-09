import { useEffect, useMemo, useState } from "react";

import { apiJson } from "../lib/api";
import type { QueueState } from "../lib/types";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

export default function QueuePage() {
  const { token } = useAuth();
  const { queueCount: liveQueueCount, connected } = useSocket();

  const [state, setState] = useState<QueueState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shownQueueCount = useMemo(() => {
    if (liveQueueCount !== null) return liveQueueCount;
    return state?.queueCount ?? 0;
  }, [liveQueueCount, state?.queueCount]);

  useEffect(() => {
    if (!token) return;

    apiJson<QueueState>("/queue", { token })
      .then(setState)
      .catch(() => setError("Failed to load queue"));
  }, [token]);

  async function refresh() {
    if (!token) return;
    const data = await apiJson<QueueState>("/queue", { token });
    setState(data);
  }

  async function join() {
    if (!token) return;
    setBusy(true);
    setError(null);

    try {
      await apiJson<{ queued: boolean; matchFound: boolean; matchId: string | null; queueCount: number }>(
        "/queue/join",
        {
          method: "POST",
          token
        }
      );

      await refresh();
    } catch (err: any) {
      setError(err?.message ?? "Failed to join queue");
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    if (!token) return;
    setBusy(true);
    setError(null);

    try {
      await apiJson<{ left: boolean; queueCount: number }>("/queue/leave", { method: "POST", token });
      await refresh();
    } catch (err: any) {
      setError(err?.message ?? "Failed to leave queue");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title">Queue</div>
        <div className="card-body">
          <div className="row">
            <div>
              <div className="mono">Players in queue: {shownQueueCount}</div>
              <div className="muted">Realtime: {connected ? "connected" : "offline"}</div>
            </div>
            <div className="stack-h">
              <button className="btn btn-primary" onClick={join} disabled={busy || state?.inQueue}>
                Join
              </button>
              <button className="btn btn-ghost" onClick={leave} disabled={busy || !state?.inQueue}>
                Leave
              </button>
            </div>
          </div>

          {state?.inQueue ? (
            <div className="alert">You are queued (ELO snapshot: {state.entry?.elo}).</div>
          ) : (
            <div className="muted">Not in queue.</div>
          )}

          {error ? <div className="alert alert-danger">{error}</div> : null}
        </div>
      </div>

      <div className="card">
        <div className="card-title">How it works</div>
        <div className="card-body muted">
          Matchmaking groups players by closest ELO and creates a 5v5 match when 10 players are available.
        </div>
      </div>
    </div>
  );
}
