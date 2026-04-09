import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import MatchPage from "./pages/MatchPage";
import QueuePage from "./pages/QueuePage";

export default function App() {
  const { token } = useAuth();

  return (
    <Routes>
      <Route path="/auth" element={!token ? <AuthPage /> : <Navigate to="/" replace />} />

      <Route element={token ? <Layout /> : <Navigate to="/auth" replace />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/match/:id" element={<MatchPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
      </Route>

      <Route path="*" element={<Navigate to={token ? "/" : "/auth"} replace />} />
    </Routes>
  );
}
