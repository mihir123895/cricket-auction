import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { statsAPI, tournamentAPI } from '../../services/api';
import { ChevronLeft, TrendingUp, Target } from 'lucide-react';

const StatsPage = () => {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('batting');

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [tournamentRes, statsRes] = await Promise.all([
        tournamentAPI.getById(id),
        tournamentAPI.getStats(id)
      ]);
      setTournament(tournamentRes.data.data);
      setStats(statsRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'batting', label: 'Batting' },
    { id: 'bowling', label: 'Bowling' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${id}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Tournament
      </Link>

      <h1 className="text-3xl font-bold mb-2">Statistics</h1>
      <p className="text-gray-600 mb-8">{tournament?.name}</p>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card animate-pulse p-8">
          <div className="h-96 bg-gray-200 rounded" />
        </div>
      ) : (
        <div className="card overflow-hidden">
          {activeTab === 'batting' && (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Player</th>
                    <th className="text-center">Mat</th>
                    <th className="text-center">Inns</th>
                    <th className="text-center">Runs</th>
                    <th className="text-center">HS</th>
                    <th className="text-center">Avg</th>
                    <th className="text-center">SR</th>
                    <th className="text-center">4s</th>
                    <th className="text-center">6s</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.topRunScorers?.map((player, index) => (
                    <tr key={player._id}>
                      <td className="font-semibold">{index + 1}</td>
                      <td>
                        <Link to={`/players/${player._id}`} className="flex items-center hover:text-primary-600">
                          {player.photo ? (
                            <img src={player.photo} alt={player.name} className="w-8 h-8 rounded-full mr-3 object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gray-200 mr-3 flex items-center justify-center text-xs">
                              {player.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{player.name}</p>
                            <p className="text-xs text-gray-500">{player.team?.shortName}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="text-center stats-number">{player.stats?.matches || 0}</td>
                      <td className="text-center stats-number">{player.stats?.innings || 0}</td>
                      <td className="text-center stats-number font-semibold">{player.stats?.runs || 0}</td>
                      <td className="text-center stats-number">
                        {player.stats?.highestScore || 0}{player.stats?.isHighestNotOut ? '*' : ''}
                      </td>
                      <td className="text-center stats-number">{player.stats?.battingAverage?.toFixed(2) || '-'}</td>
                      <td className="text-center stats-number">{player.stats?.strikeRate?.toFixed(2) || '-'}</td>
                      <td className="text-center stats-number">{player.stats?.fours || 0}</td>
                      <td className="text-center stats-number">{player.stats?.sixes || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'bowling' && (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Player</th>
                    <th className="text-center">Mat</th>
                    <th className="text-center">Overs</th>
                    <th className="text-center">Wkts</th>
                    <th className="text-center">BBI</th>
                    <th className="text-center">Avg</th>
                    <th className="text-center">Econ</th>
                    <th className="text-center">4W</th>
                    <th className="text-center">5W</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.topWicketTakers?.map((player, index) => (
                    <tr key={player._id}>
                      <td className="font-semibold">{index + 1}</td>
                      <td>
                        <Link to={`/players/${player._id}`} className="flex items-center hover:text-primary-600">
                          {player.photo ? (
                            <img src={player.photo} alt={player.name} className="w-8 h-8 rounded-full mr-3 object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gray-200 mr-3 flex items-center justify-center text-xs">
                              {player.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{player.name}</p>
                            <p className="text-xs text-gray-500">{player.team?.shortName}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="text-center stats-number">{player.stats?.matches || 0}</td>
                      <td className="text-center stats-number">{player.stats?.oversBowled || 0}</td>
                      <td className="text-center stats-number font-semibold">{player.stats?.wickets || 0}</td>
                      <td className="text-center stats-number">
                        {player.stats?.bestBowlingWickets || 0}/{player.stats?.bestBowlingRuns || 0}
                      </td>
                      <td className="text-center stats-number">{player.stats?.bowlingAverage?.toFixed(2) || '-'}</td>
                      <td className="text-center stats-number">{player.stats?.economyRate?.toFixed(2) || '-'}</td>
                      <td className="text-center stats-number">{player.stats?.fourWickets || 0}</td>
                      <td className="text-center stats-number">{player.stats?.fiveWickets || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StatsPage;
