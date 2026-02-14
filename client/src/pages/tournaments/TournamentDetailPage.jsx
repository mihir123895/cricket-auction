import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tournamentAPI, teamAPI, matchAPI } from '../../services/api';
import { 
  Trophy, Calendar, Users, MapPin, Gavel, Play, 
  BarChart2, Award, ChevronRight, TrendingUp
} from 'lucide-react';

const TournamentDetailPage = () => {
  const { id } = useParams();
  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tournamentRes, teamsRes, matchesRes] = await Promise.all([
        tournamentAPI.getById(id),
        teamAPI.getByTournament(id),
        matchAPI.getByTournament(id, { limit: 5 })
      ]);
      setTournament(tournamentRes.data.data);
      setTeams(teamsRes.data.data);
      setMatches(matchesRes.data.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      setup: 'badge-gray',
      auction_live: 'badge-warning',
      matches_live: 'badge-success',
      completed: 'badge-primary'
    };
    return badges[status] || 'badge-gray';
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded-xl mb-8" />
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4" />
          <div className="h-4 bg-gray-200 rounded w-1/4" />
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold">Tournament not found</h2>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <span className={`badge ${getStatusBadge(tournament.status)} mb-4`}>
                {tournament.status.replace('_', ' ').toUpperCase()}
              </span>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">{tournament.name}</h1>
              <p className="text-primary-200 text-lg">{tournament.season}</p>
              
              <div className="flex flex-wrap gap-4 mt-4 text-sm">
                <span className="flex items-center text-primary-200">
                  <Calendar className="w-4 h-4 mr-2" />
                  {new Date(tournament.startDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
                {tournament.venue?.name && (
                  <span className="flex items-center text-primary-200">
                    <MapPin className="w-4 h-4 mr-2" />
                    {tournament.venue.name}
                  </span>
                )}
                <span className="flex items-center text-primary-200">
                  <Users className="w-4 h-4 mr-2" />
                  {teams.length} Teams
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            to={`/tournaments/${id}/points-table`}
            className="card p-4 hover:shadow-lg transition-shadow flex items-center"
          >
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold">Points Table</p>
              <p className="text-sm text-gray-500">View standings</p>
            </div>
          </Link>

          <Link
            to={`/tournaments/${id}/matches`}
            className="card p-4 hover:shadow-lg transition-shadow flex items-center"
          >
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
              <Play className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="font-semibold">Matches</p>
              <p className="text-sm text-gray-500">View schedule</p>
            </div>
          </Link>

          <Link
            to={`/tournaments/${id}/stats`}
            className="card p-4 hover:shadow-lg transition-shadow flex items-center"
          >
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <BarChart2 className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="font-semibold">Statistics</p>
              <p className="text-sm text-gray-500">Player stats</p>
            </div>
          </Link>

          <Link
            to={`/tournaments/${id}/auction`}
            className="card p-4 hover:shadow-lg transition-shadow flex items-center"
          >
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mr-4">
              <Gavel className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="font-semibold">Auction</p>
              <p className="text-sm text-gray-500">View results</p>
            </div>
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Teams */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="card-header flex justify-between items-center">
                <h2 className="font-semibold text-lg">Teams</h2>
                <Link
                  to={`/tournaments/${id}/teams`}
                  className="text-primary-600 hover:text-primary-700 text-sm flex items-center"
                >
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="p-4">
                {teams.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {teams.slice(0, 6).map((team) => (
                      <Link
                        key={team._id}
                        to={`/teams/${team._id}`}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div 
                          className="w-12 h-12 rounded-lg flex items-center justify-center mr-3"
                          style={{ backgroundColor: team.primaryColor + '20' }}
                        >
                          {team.logo ? (
                            <img src={team.logo} alt={team.name} className="w-8 h-8 object-contain" />
                          ) : (
                            <span 
                              className="text-lg font-bold"
                              style={{ color: team.primaryColor }}
                            >
                              {team.shortName}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{team.name}</p>
                          <p className="text-sm text-gray-500">{team.squad?.length || 0} players</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No teams added yet</p>
                )}
              </div>
            </div>

            {/* Recent Matches */}
            <div className="card mt-6">
              <div className="card-header flex justify-between items-center">
                <h2 className="font-semibold text-lg">Recent Matches</h2>
                <Link
                  to={`/tournaments/${id}/matches`}
                  className="text-primary-600 hover:text-primary-700 text-sm flex items-center"
                >
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="divide-y">
                {matches.length > 0 ? (
                  matches.map((match) => (
                    <Link
                      key={match._id}
                      to={`/matches/${match._id}`}
                      className="block p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <span className="text-sm text-gray-500">Match {match.matchNumber}</span>
                          <span className="font-medium">
                            {match.team1?.shortName} vs {match.team2?.shortName}
                          </span>
                        </div>
                        <span className={`badge ${
                          match.status === 'completed' ? 'badge-success' :
                          match.status === 'live' ? 'badge-danger' : 'badge-gray'
                        }`}>
                          {match.status}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No matches scheduled yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Tournament Info */}
            <div className="card p-5">
              <h3 className="font-semibold mb-4">Tournament Info</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Format</dt>
                  <dd className="font-medium">{tournament.config?.matchFormat || 'T20'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Overs</dt>
                  <dd className="font-medium">{tournament.config?.oversPerInnings || 20}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Teams</dt>
                  <dd className="font-medium">{tournament.config?.numberOfTeams || 8}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Budget/Team</dt>
                  <dd className="font-medium">
                    ₹{((tournament.config?.budgetPerTeam || 0) / 10000000).toFixed(1)} Cr
                  </dd>
                </div>
              </dl>
            </div>

            {/* Awards */}
            {tournament.awards?.orangeCap?.player && (
              <div className="card p-5">
                <h3 className="font-semibold mb-4 flex items-center">
                  <Award className="w-5 h-5 mr-2 text-amber-500" />
                  Awards
                </h3>
                <div className="space-y-4">
                  {tournament.awards.orangeCap?.player && (
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                        🧢
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Orange Cap</p>
                        <p className="font-medium">{tournament.awards.orangeCap.player.name}</p>
                        <p className="text-sm text-gray-600">{tournament.awards.orangeCap.runs} runs</p>
                      </div>
                    </div>
                  )}
                  {tournament.awards.purpleCap?.player && (
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                        🧢
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Purple Cap</p>
                        <p className="font-medium">{tournament.awards.purpleCap.player.name}</p>
                        <p className="text-sm text-gray-600">{tournament.awards.purpleCap.wickets} wickets</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TournamentDetailPage;
