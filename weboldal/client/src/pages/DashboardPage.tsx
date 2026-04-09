import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { apiJson } from "../lib/api";
import type { MatchDto } from "../lib/types";
import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { token, user } = useAuth();
  const [activeMatch, setActiveMatch] = useState<MatchDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    setLoading(true);
    apiJson<{ match: MatchDto | null }>("/matches/my/active", { token })
      .then((data) => {
        if (cancelled) return;
        setActiveMatch(data.match);
      })
      .catch(() => {
        if (cancelled) return;
        setActiveMatch(null);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="stack">
      <div className="grid-2">
        <div className="card">
          <div className="card-title">Profile</div>
          <div className="card-body">
            <div className="row">
              <div className="muted">Player</div>
              <div className="mono">{user?.username}</div>
            </div>
            <div className="row">
              <div className="muted">ELO</div>
              <div className="mono">{user?.elo}</div>
            </div>
            <div className="row">
              <div className="muted">Role</div>
              <div className="mono">{user?.role}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Quick actions</div>
          <div className="card-body">
            <div className="stack">
              <Link className="btn btn-primary" to="/queue">
                Go to queue
              </Link>
              <Link className="btn btn-ghost" to="/leaderboard">
                View leaderboard
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Active match</div>
        <div className="card-body">
          {loading ? (
            <div className="muted">Loading...</div>
          ) : activeMatch ? (
            <div className="row">
              <div>
                <div className="mono">{activeMatch.id}</div>
                <div className="muted">Status: {activeMatch.status}</div>
              </div>
              <Link className="btn btn-primary" to={`/match/${activeMatch.id}`}>
                Open
              </Link>
            </div>
          ) : (
            <div className="muted">No active match.</div>
          )}
        </div>
      </div>
    </div>
  );
}
