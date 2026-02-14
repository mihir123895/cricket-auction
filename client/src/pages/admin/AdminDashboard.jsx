import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tournamentAPI, auctionAPI } from '../../services/api';
import { Trophy, Users, Calendar, Gavel, Play, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const [tournaments, setTournaments] = useState([]);
  const [stats, setStats] = useState({ tournaments: 0, liveMatches: 0, liveAuctions: 0, setupTournaments: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await tournamentAPI.getAll({ limit: 10 });
      const tournaments = res.data.data;
      setTournaments(tournaments);
      setStats({
        tournaments: tournaments.length,
        liveMatches: tournaments.filter(t => t.status === 'matches_live').length,
        liveAuctions: tournaments.filter(t => t.status === 'auction_live').length,
        setupTournaments: tournaments.filter(t => t.status === 'setup').length
      });
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initialize and start auction
  const handleStartAuction = async (tournamentId, tournamentName) => {
    if (!confirm(`Start auction for "${tournamentName}"? This will initialize the auction and begin the bidding process.`)) return;
    
    setActionLoading(tournamentId);
    try {
      await auctionAPI.initialize(tournamentId);
      await auctionAPI.start(tournamentId);
      toast.success('Auction started successfully!');
      navigate(`/admin/auction/${tournamentId}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to start auction');
    } finally {
      setActionLoading(null);
    }
  };

  const QuickAction = ({ to, icon: Icon, label, color, disabled }) => (
    <Link to={disabled ? '#' : to} className={`card p-4 flex items-center ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md transition-shadow'}`}>
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center mr-4 ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <span className="font-medium">{label}</span>
    </Link>
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
        <p className="text-gray-600">Manage your cricket tournaments from here</p>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Tournaments</p>
              <p className="text-3xl font-bold">{stats.tournaments}</p>
            </div>
            <Trophy className="w-10 h-10 text-primary-200" />
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Live Matches</p>
              <p className="text-3xl font-bold">{stats.liveMatches}</p>
            </div>
            <Play className="w-10 h-10 text-green-200" />
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Live Auctions</p>
              <p className="text-3xl font-bold">{stats.liveAuctions}</p>
            </div>
            <Gavel className="w-10 h-10 text-amber-200" />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {hasRole('admin') && (
          <>
            <QuickAction to="/admin/tournaments" icon={Trophy} label="Manage Tournaments" color="bg-primary-600" />
            <QuickAction to="/admin/teams" icon={Users} label="Manage Teams" color="bg-green-600" />
            <QuickAction to="/admin/players" icon={Users} label="Manage Players" color="bg-purple-600" />
          </>
        )}
        {hasRole('admin', 'auctioneer') && stats.liveAuctions > 0 && (
          <QuickAction to={`/admin/auction/${tournaments.find(t => t.status === 'auction_live')?._id}`} icon={Gavel} label="Live Auction Control" color="bg-amber-600" />
        )}
        {hasRole('admin', 'scorer') && (
          <QuickAction to="/admin/matches" icon={Calendar} label="Manage Matches" color="bg-orange-600" />
        )}
        {hasRole('admin', 'scorer') && stats.liveMatches > 0 && (
          <QuickAction to="/admin/matches" icon={Target} label="Live Scoring" color="bg-red-600" />
        )}
      </div>

      {/* Pending Auctions Notice for Admin/Auctioneer */}
      {hasRole('admin', 'auctioneer') && stats.setupTournaments > 0 && (
        <div className="card bg-amber-50 border-amber-200 p-4 mb-8">
          <div className="flex items-center">
            <Gavel className="w-6 h-6 text-amber-600 mr-3" />
            <div>
              <p className="font-semibold text-amber-800">{stats.setupTournaments} Tournament{stats.setupTournaments > 1 ? 's' : ''} Ready for Auction</p>
              <p className="text-sm text-amber-700">Click "Start Auction" on any setup tournament below to begin the auction process.</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Tournaments */}
      <h2 className="text-lg font-semibold mb-4">Recent Tournaments</h2>
      <div className="card overflow-hidden">
        {loading ? (
          <div className="animate-pulse p-8"><div className="h-32 bg-gray-200 rounded" /></div>
        ) : tournaments.length > 0 ? (
          <table className="table">
            <thead>
              <tr><th>Tournament</th><th>Status</th><th>Teams</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {tournaments.slice(0, 5).map((t) => (
                <tr key={t._id}>
                  <td>
                    <Link to={`/tournaments/${t._id}`} className="font-medium hover:text-primary-600">{t.name}</Link>
                    <br/>
                    <span className="text-xs text-gray-500">{t.season}</span>
                  </td>
                  <td>
                    <span className={`badge ${
                      t.status === 'matches_live' ? 'badge-success' : 
                      t.status === 'auction_live' ? 'badge-warning' : 
                      t.status === 'completed' ? 'badge-primary' :
                      'badge-gray'
                    }`}>
                      {t.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>{t.teams?.length || 0}</td>
                  <td>
                    <div className="flex gap-2 flex-wrap">
                      {/* Setup - Start Auction button */}
                      {t.status === 'setup' && hasRole('admin', 'auctioneer') && (
                        <button 
                          onClick={() => handleStartAuction(t._id, t.name)}
                          disabled={actionLoading === t._id}
                          className="btn btn-warning text-xs py-1 px-2 flex items-center"
                        >
                          {actionLoading === t._id ? (
                            <span className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full mr-1" />
                          ) : (
                            <Gavel className="w-3 h-3 mr-1" />
                          )}
                          Start Auction
                        </button>
                      )}
                      
                      {/* Auction Live - Go to Auction Control */}
                      {t.status === 'auction_live' && hasRole('admin', 'auctioneer') && (
                        <Link to={`/admin/auction/${t._id}`} className="btn btn-warning text-xs py-1 px-2 flex items-center">
                          <Gavel className="w-3 h-3 mr-1" />
                          Auction Control
                        </Link>
                      )}
                      
                      {/* Matches Live - Go to Scoring */}
                      {t.status === 'matches_live' && hasRole('admin', 'scorer') && (
                        <Link to={`/admin/matches`} className="btn btn-success text-xs py-1 px-2 flex items-center">
                          <Target className="w-3 h-3 mr-1" />
                          Scoring
                        </Link>
                      )}
                      
                      {/* Admin Edit */}
                      {hasRole('admin') && (
                        <Link to={`/admin/tournaments`} className="btn btn-secondary text-xs py-1 px-2">
                          Manage
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center text-gray-500">No tournaments yet</div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
