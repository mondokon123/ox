import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import { apiJson } from "../lib/api";
import type { MatchDto } from "../lib/types";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

export default function MatchPage() {
  const { id } = useParams();
  const matchId = id ?? "";

  const { token } = useAuth();
  const { matches } = useSocket();

  const [match, setMatch] = useState<MatchDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const liveMatch = useMemo(() => {
    return matches[matchId] ?? null;
  }, [matches, matchId]);

  useEffect(() => {
    if (liveMatch) setMatch(liveMatch);
  }, [liveMatch]);

  useEffect(() => {
    if (!token || !matchId) return;

    let cancelled = false;

    apiJson<{ match: MatchDto }>(`/matches/${matchId}`, { token })
      .then((data) => {
        if (cancelled) return;
        setMatch(data.match);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.message ?? "Failed to load match");
      });

    return () => {
      cancelled = true;
    };
  }, [token, matchId]);

  const [teamAScore, setTeamAScore] = useState<number>(0);
  const [teamBScore, setTeamBScore] = useState<number>(0);

  useEffect(() => {
    if (!match) return;
    setTeamAScore(match.teamAScore);
    setTeamBScore(match.teamBScore);
  }, [match?.teamAScore, match?.teamBScore]);

  async function start() {
    if (!token || !matchId) return;
    setBusy(true);
    setError(null);

    try {
      const data = await apiJson<{ match: MatchDto }>(`/matches/${matchId}/start`, { method: "POST", token });
      setMatch(data.match);
    } catch (err: any) {
      setError(err?.message ?? "Failed to start match");
    } finally {
      setBusy(false);
    }
  }

  async function updateScore() {
    if (!token || !matchId) return;
    setBusy(true);
    setError(null);

    try {
      const data = await apiJson<{ match: MatchDto }>(`/matches/${matchId}/score`, {
        method: "PATCH",
        token,
        body: { teamAScore, teamBScore }
      });
      setMatch(data.match);
    } catch (err: any) {
      setError(err?.message ?? "Failed to update score");
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!token || !matchId) return;
    setBusy(true);
    setError(null);

    try {
      const data = await apiJson<{ match: MatchDto; eloDelta: { teamA: number; teamB: number; expectedA: number } }>(
        `/matches/${matchId}/finish`,
        {
          method: "POST",
          token,
          body: { teamAScore, teamBScore }
        }
      );

      setMatch(data.match);
    } catch (err: any) {
      setError(err?.message ?? "Failed to finish match");
    } finally {
      setBusy(false);
    }
  }

  if (!match) {
    return (
      <div className="card">
        <div className="card-title">Match</div>
        <div className="card-body muted">Loading...</div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="card-title">Match</div>
        <div className="card-body">
          <div className="row">
            <div>
              <div className="mono">{match.id}</div>
              <div className="muted">Status: {match.status}</div>
            </div>
            <div className="score">
              <div className="score-pill">A: {match.teamAScore}</div>
              <div className="score-pill">B: {match.teamBScore}</div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="panel">
              <div className="panel-title">Team A</div>
              <div className="panel-body">
                {match.teams.A.map((p) => (
                  <div key={p.userId} className="row">
                    <div className="mono">{p.username}</div>
                    <div className="muted">
                      {p.eloBefore}
                      {p.eloAfter !== null ? ` → ${p.eloAfter}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-title">Team B</div>
              <div className="panel-body">
                {match.teams.B.map((p) => (
                  <div key={p.userId} className="row">
                    <div className="mono">{p.username}</div>
                    <div className="muted">
                      {p.eloBefore}
                      {p.eloAfter !== null ? ` → ${p.eloAfter}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {error ? (
            <div className="alert alert-danger" style={{ marginTop: 16 }}>
              {error}
            </div>
          ) : null}

          <div className="divider" />

          <div className="row" style={{ alignItems: "flex-end" }}>
            <div className="stack-h" style={{ gap: 12 }}>
              <label className="label">
                Team A
                <input
                  className="input"
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  value={teamAScore}
                  onChange={(e) => setTeamAScore(Number(e.target.value))}
                />
              </label>
              <label className="label">
                Team B
                <input
                  className="input"
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  value={teamBScore}
                  onChange={(e) => setTeamBScore(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="stack-h">
              {match.status === "QUEUED" ? (
                <button className="btn btn-primary" onClick={start} disabled={busy}>
                  Start
                </button>
              ) : null}
              <button className="btn btn-ghost" onClick={updateScore} disabled={busy || match.status === "FINISHED"}>
                Update
              </button>
              <button className="btn btn-danger" onClick={finish} disabled={busy || match.status !== "LIVE"}>
                Finish
              </button>
            </div>
          </div>

          <div className="hint" style={{ marginTop: 10 }}>
            Demo controls: participants can start/update/finish matches.
          </div>
        </div>
      </div>
    </div>
  );
}
