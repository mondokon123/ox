import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? "nav-link nav-link-active" : "nav-link")}
      end={to === "/"}
    >
      {label}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout, loading } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark" />
            <div>
              <div className="brand-title">ONYXIA ESPORT</div>
              <div className="brand-sub">CS2 Competitive</div>
            </div>
          </div>

          <nav className="nav">
            <NavItem to="/" label="Dashboard" />
            <NavItem to="/queue" label="Queue" />
            <NavItem to="/leaderboard" label="Leaderboard" />
          </nav>

          <div className="topbar-right">
            <div className="user-chip">
              {loading ? "Loading..." : user ? `${user.username} • ${user.elo} ELO` : ""}
            </div>
            <button className="btn btn-ghost" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
