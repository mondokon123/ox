import { useEffect, useState } from "react";

import { apiJson } from "../lib/api";

type LeaderboardUser = { id: string; username: string; elo: number };

export default function LeaderboardPage() {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    apiJson<{ users: LeaderboardUser[] }>("/users/leaderboard")
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.message ?? "Failed to load leaderboard");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="card">
      <div className="card-title">Leaderboard</div>
      <div className="card-body">
        {loading ? <div className="muted">Loading...</div> : null}
        {error ? <div className="alert alert-danger">{error}</div> : null}

        <div className="table">
          <div className="table-row table-head">
            <div>#</div>
            <div>Player</div>
            <div style={{ textAlign: "right" }}>ELO</div>
          </div>
          {users.map((u, idx) => (
            <div className="table-row" key={u.id}>
              <div className="muted">{idx + 1}</div>
              <div className="mono">{u.username}</div>
              <div className="mono" style={{ textAlign: "right" }}>
                {u.elo}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
