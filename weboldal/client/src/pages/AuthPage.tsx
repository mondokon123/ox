import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

type Mode = "login" | "register";

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const subtitle = useMemo(() => {
    return mode === "login" ? "Sign in to queue and play" : "Create your ONYXIA account";
  }, [mode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      if (mode === "login") {
        await login({ username, password });
      } else {
        await register({ username, password });
      }

      navigate("/");
    } catch (err: any) {
      setError(err?.message ?? "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-title">ONYXIA ESPORT</div>
          <div className="auth-subtitle">{subtitle}</div>
        </div>

        <div className="auth-tabs">
          <button
            className={mode === "login" ? "tab tab-active" : "tab"}
            onClick={() => setMode("login")}
            type="button"
          >
            Login
          </button>
          <button
            className={mode === "register" ? "tab tab-active" : "tab"}
            onClick={() => setMode("register")}
            type="button"
          >
            Register
          </button>
        </div>

        <form onSubmit={onSubmit} className="form">
          <label className="label">
            Username
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. onyx_player"
              autoComplete="username"
              minLength={3}
              maxLength={24}
              required
            />
          </label>

          <label className="label">
            Password
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="min 8 chars"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={8}
              maxLength={72}
              required
            />
          </label>

          {error ? <div className="alert alert-danger">{error}</div> : null}

          <button className="btn btn-primary" disabled={busy} type="submit">
            {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
          </button>

          <div className="hint">
            Seeded admin (optional): <span className="mono">admin / admin123</span>
          </div>
        </form>
      </div>
    </div>
  );
}
