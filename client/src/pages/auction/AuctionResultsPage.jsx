import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auctionAPI, tournamentAPI, reportAPI } from '../../services/api';
import { ChevronLeft, Download, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const AuctionResultsPage = () => {
  const { tournamentId } = useParams();
  const { hasRole } = useAuth();
  const [results, setResults] = useState(null);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    fetchData();
  }, [tournamentId]);

  const fetchData = async () => {
    try {
      const [tournamentRes, resultsRes] = await Promise.all([
        tournamentAPI.getById(tournamentId),
        auctionAPI.getResults(tournamentId)
      ]);
      setTournament(tournamentRes.data.data);
      setResults(resultsRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (amount) => {
    if (!amount) return '₹0';
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
    return `₹${amount.toLocaleString()}`;
  };

  // Download single team squad PDF
  const handleDownloadTeamSquad = async (teamId, teamName) => {
    setDownloading(teamId);
    try {
      const response = await reportAPI.getTeamSquadReport(teamId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `squad-${teamName.replace(/\s+/g, '-')}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(`${teamName} squad PDF downloaded!`);
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error(error);
    } finally {
      setDownloading(null);
    }
  };

  // Download all teams squads PDF
  const handleDownloadAllSquads = async () => {
    setDownloading('all');
    try {
      const response = await reportAPI.getAllSquadsReport(tournamentId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `all-squads-${tournament?.shortName || 'tournament'}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('All squads PDF downloaded!');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error(error);
    } finally {
      setDownloading(null);
    }
  };

  // Download auction report PDF
  const handleDownloadAuctionReport = async () => {
    setDownloading('auction');
    try {
      const response = await reportAPI.getAuctionReport(tournamentId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `auction-report-${tournament?.shortName || 'tournament'}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Auction report PDF downloaded!');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error(error);
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${tournamentId}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Tournament
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Auction Results</h1>
          <p className="text-gray-600">{tournament?.name}</p>
        </div>
        
        {hasRole('admin', 'auctioneer', 'team_owner') && (
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handleDownloadAuctionReport}
              disabled={downloading === 'auction'}
              className="btn btn-primary"
            >
              {downloading === 'auction' ? (
                <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              Auction Report
            </button>
            <button
              onClick={handleDownloadAllSquads}
              disabled={downloading === 'all'}
              className="btn btn-success"
            >
              {downloading === 'all' ? (
                <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              All Squads PDF
            </button>
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid sm:grid-cols-4 gap-4 mb-8">
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-primary-600">{results?.stats?.totalPlayers || 0}</p>
          <p className="text-sm text-gray-500">Total Players</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-green-600">{results?.stats?.soldPlayers || 0}</p>
          <p className="text-sm text-gray-500">Sold</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-red-600">{results?.stats?.unsoldPlayers || 0}</p>
          <p className="text-sm text-gray-500">Unsold</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold">{formatPrice(results?.stats?.totalSpent)}</p>
          <p className="text-sm text-gray-500">Total Spent</p>
        </div>
      </div>

      {/* Teams */}
      <h2 className="text-xl font-bold mb-4">Team Squads</h2>
      <div className="grid md:grid-cols-2 gap-6">
        {results?.teams?.map((team) => (
          <div key={team.id} className="card">
            <div className="card-header flex items-center justify-between">
              <div className="flex items-center">
                {team.logo && <img src={team.logo} alt="" className="w-10 h-10 mr-3 rounded" />}
                <div>
                  <h3 className="font-semibold">{team.name}</h3>
                  <p className="text-sm text-gray-500">
                    {team.squadSize} players | Spent: {formatPrice(team.budget?.spent)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-green-600">
                  {formatPrice(team.budget?.remaining)}
                </span>
                {hasRole('admin', 'auctioneer', 'team_owner') && (
                  <button
                    onClick={() => handleDownloadTeamSquad(team.id, team.shortName || team.name)}
                    disabled={downloading === team.id}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Download Squad PDF"
                  >
                    {downloading === team.id ? (
                      <span className="animate-spin w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full block" />
                    ) : (
                      <Download className="w-4 h-4 text-primary-600" />
                    )}
                  </button>
                )}
              </div>
            </div>
            <div className="p-4">
              <div className="space-y-2">
                {team.squad?.slice(0, 5).map((item) => (
                  <div key={item.player?._id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center">
                      <span className="badge badge-gray text-xs mr-2">{item.player?.role}</span>
                      <span>{item.player?.name}</span>
                    </div>
                    <span className="player-price text-green-600">{formatPrice(item.purchasePrice)}</span>
                  </div>
                ))}
                {team.squadSize > 5 && (
                  <Link to={`/teams/${team.id}`} className="text-primary-600 text-sm hover:underline">
                    View all {team.squadSize} players →
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AuctionResultsPage;
