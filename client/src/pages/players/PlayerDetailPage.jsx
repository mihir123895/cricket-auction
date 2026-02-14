import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { playerAPI } from '../../services/api';
import { ChevronLeft, User } from 'lucide-react';
import PlayerCard from '../../components/PlayerCard';

const PlayerDetailPage = () => {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    playerAPI.getById(id).then(res => { setPlayer(res.data.data); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" /></div>;
  if (!player) return <div className="text-center py-16">Player not found</div>;

  const stats = player.stats || {};

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${player.tournament?._id}/players`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />Back
      </Link>

      <div className="card mb-8">
        <div className="p-8">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-8">
            <PlayerCard 
              player={player}
              variant="large"
              teamLogo={player.team?.logo}
              showLocation={true}
              showRole={true}
            />
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-3">{player.name}</h1>
              {player.team && (
                <Link to={`/teams/${player.team._id}`} className="flex items-center gap-2 text-lg text-primary-600 hover:text-primary-700 mb-4">
                  <img src={player.team.logo} alt={player.team.name} className="w-8 h-8 rounded" />
                  {player.team.name}
                </Link>
              )}
              <div className="flex flex-wrap gap-2">
                <span className="badge badge-lg badge-primary">{player.role}</span>
                {player.location && <span className="badge badge-lg badge-outline">📍 {player.location}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-6">
          <h2 className="text-2xl font-semibold mb-6">Batting Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.matches || 0}</p><p className="text-xs text-gray-500">Matches</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.runs || 0}</p><p className="text-xs text-gray-500">Runs</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.highestScore || 0}{stats.isHighestNotOut ? '*' : ''}</p><p className="text-xs text-gray-500">Highest</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.battingAverage?.toFixed(2) || '-'}</p><p className="text-xs text-gray-500">Average</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.strikeRate?.toFixed(2) || '-'}</p><p className="text-xs text-gray-500">SR</p></div>
          </div>
        </div>

        <div className="border-t p-6">
          <h2 className="text-2xl font-semibold mb-6">Bowling Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.oversBowled || 0}</p><p className="text-xs text-gray-500">Overs</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.wickets || 0}</p><p className="text-xs text-gray-500">Wickets</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.bestBowlingWickets || 0}/{stats.bestBowlingRuns || 0}</p><p className="text-xs text-gray-500">Best</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.bowlingAverage?.toFixed(2) || '-'}</p><p className="text-xs text-gray-500">Average</p></div>
            <div className="p-3 bg-gray-50 rounded"><p className="text-2xl font-bold">{stats.economyRate?.toFixed(2) || '-'}</p><p className="text-xs text-gray-500">Economy</p></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerDetailPage;
