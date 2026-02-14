import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Tournament Pages
import TournamentsPage from './pages/tournaments/TournamentsPage';
import TournamentDetailPage from './pages/tournaments/TournamentDetailPage';
import PointsTablePage from './pages/tournaments/PointsTablePage';
import StatsPage from './pages/tournaments/StatsPage';
import AwardsPage from './pages/tournaments/AwardsPage';

// Match Pages
import MatchesPage from './pages/matches/MatchesPage';
import MatchDetailPage from './pages/matches/MatchDetailPage';
import LiveScorePage from './pages/matches/LiveScorePage';
import OBSScoreOverlay from './pages/overlay/OBSScoreOverlay';
import AuctionStripOverlay from './pages/overlay/AuctionStripOverlay';
import AdminAuctionStripOBS from './pages/overlay/AdminAuctionStripOBS';

// Auction Pages
import AuctionLivePage from './pages/auction/AuctionLivePage';
import AuctionResultsPage from './pages/auction/AuctionResultsPage';

// Team Pages
import TeamsPage from './pages/teams/TeamsPage';
import TeamDetailPage from './pages/teams/TeamDetailPage';

// Player Pages
import PlayersPage from './pages/players/PlayersPage';
import PlayerDetailPage from './pages/players/PlayerDetailPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageTournaments from './pages/admin/ManageTournaments';
import ManageTeams from './pages/admin/ManageTeams';
import ManagePlayers from './pages/admin/ManagePlayers';
import ManageMatches from './pages/admin/ManageMatches';
import ManageUsers from './pages/admin/ManageUsers';
import AuctionControl from './pages/admin/AuctionControl';
import ScoringPanel from './pages/admin/ScoringPanel';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <Routes>
      {/* OBS Overlay Routes (NO LAYOUT, PUBLIC) */}
      <Route path="/overlay/match/:id" element={<OBSScoreOverlay />} />
      <Route path="/overlay/auction/:tournamentId" element={<AuctionStripOverlay />} />
      <Route path="/overlay/auction-admin/:tournamentId" element={<AdminAuctionStripOBS />} />

      {/* Public Routes with Layout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Tournament Routes */}
        <Route path="/tournaments" element={<TournamentsPage />} />
        <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="/tournaments/:id/points-table" element={<PointsTablePage />} />
        <Route path="/tournaments/:id/stats" element={<StatsPage />} />
        <Route path="/tournaments/:id/awards" element={<AwardsPage />} />

        {/* Match Routes */}
        <Route path="/tournaments/:tournamentId/matches" element={<MatchesPage />} />
        <Route path="/matches/:id" element={<MatchDetailPage />} />
        <Route path="/matches/:id/live" element={<LiveScorePage />} />

        {/* Auction Routes */}
        <Route path="/tournaments/:tournamentId/auction" element={<AuctionLivePage />} />
        <Route path="/tournaments/:tournamentId/auction/results" element={<AuctionResultsPage />} />

        {/* Team Routes */}
        <Route path="/tournaments/:tournamentId/teams" element={<TeamsPage />} />
        <Route path="/teams/:id" element={<TeamDetailPage />} />

        {/* Player Routes */}
        <Route path="/tournaments/:tournamentId/players" element={<PlayersPage />} />
        <Route path="/players/:id" element={<PlayerDetailPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin', 'auctioneer', 'scorer']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route
          path="tournaments"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageTournaments />
            </ProtectedRoute>
          }
        />
        <Route
          path="teams"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageTeams />
            </ProtectedRoute>
          }
        />
        <Route
          path="players"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManagePlayers />
            </ProtectedRoute>
          }
        />
        <Route
          path="matches"
          element={
            <ProtectedRoute allowedRoles={['admin', 'scorer']}>
              <ManageMatches />
            </ProtectedRoute>
          }
        />
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageUsers />
            </ProtectedRoute>
          }
        />
        <Route
          path="auction/:tournamentId"
          element={
            <ProtectedRoute allowedRoles={['admin', 'auctioneer']}>
              <AuctionControl />
            </ProtectedRoute>
          }
        />
        <Route
          path="scoring/:matchId"
          element={
            <ProtectedRoute allowedRoles={['admin', 'scorer', 'auctioneer']}>
              <ScoringPanel />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 404 Route */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-300">404</h1>
              <p className="text-xl text-gray-600 mt-4">Page not found</p>
              <a href="/" className="btn btn-primary mt-6 inline-block">
                Go Home
              </a>
            </div>
          </div>
        }
      />
    </Routes>
  );
}

export default App;
