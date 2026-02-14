import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teamAPI, reportAPI } from '../../services/api';
import { ChevronLeft, Users, Trophy, Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import PlayerCard from '../../components/PlayerCard';

const TeamDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated, hasRole } = useAuth();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [teamRes, squadRes] = await Promise.all([
        teamAPI.getById(id),
        teamAPI.getSquad(id)
      ]);
      setTeam(teamRes.data.data);
      setSquad(squadRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (amount) => {
    if (!amount) return '-';
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
    return `₹${amount.toLocaleString()}`;
  };

  // Download squad PDF
  const handleDownloadSquad = async () => {
    setDownloading(true);
    try {
      const response = await reportAPI.getTeamSquadReport(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `squad-${team?.shortName || team?.name || 'team'}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Squad PDF downloaded!');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error(error);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" /></div>;
  if (!team) return <div className="text-center py-16">Team not found</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${team.tournament?._id}/teams`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />Back to Teams
      </Link>

      <div className="card mb-6">
        <div className="h-40 flex items-center justify-center" style={{ backgroundColor: team.primaryColor + '20' }}>
          {team.logo ? <img src={team.logo} alt={team.name} className="h-24" /> : <span className="text-5xl font-bold" style={{ color: team.primaryColor }}>{team.shortName}</span>}
        </div>
        <div className="p-6">
          <h1 className="text-3xl font-bold">{team.name}</h1>
          <p className="text-gray-500">{team.tournament?.name}</p>
          
          <div className="grid sm:grid-cols-4 gap-4 mt-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold">{squad.count || 0}</p>
              <p className="text-sm text-gray-500">Players</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold">{team.stats?.won || 0}</p>
              <p className="text-sm text-gray-500">Wins</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold">{team.stats?.points || 0}</p>
              <p className="text-sm text-gray-500">Points</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold">{formatPrice(team.budget?.remaining)}</p>
              <p className="text-sm text-gray-500">Purse Left</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Squad</h2>
        {isAuthenticated && hasRole('admin', 'auctioneer', 'team_owner') && squad.squad?.length > 0 && (
          <button
            onClick={handleDownloadSquad}
            disabled={downloading}
            className="btn btn-success"
          >
            {downloading ? (
              <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            Download Squad PDF
          </button>
        )}
      </div>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {squad.squad?.map((player) => (
          <Link key={player._id} to={`/players/${player._id}`} className="hover:scale-105 transition-transform">
            <PlayerCard 
              player={player}
              variant="default"
              teamLogo={team.logo}
              stats={{
                'Price': formatPrice(player.soldPrice),
                'Location': player.location || '-'
              }}
            />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default TeamDetailPage;
