import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { matchAPI, tournamentAPI } from '../../services/api';
import { ChevronLeft, Calendar, Play } from 'lucide-react';

const MatchesPage = () => {
  const { tournamentId } = useParams();
  const [matches, setMatches] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, [tournamentId]);

  const fetchData = async () => {
    try {
      const [tournamentRes, matchesRes] = await Promise.all([
        tournamentAPI.getById(tournamentId),
        matchAPI.getByTournament(tournamentId)
      ]);
      setTournament(tournamentRes.data.data);
      setMatches(matchesRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMatches = filter === 'all' 
    ? matches 
    : matches.filter(m => m.status === filter);

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: 'badge-gray',
      live: 'badge-danger',
      completed: 'badge-success',
      abandoned: 'badge-warning'
    };
    return badges[status] || 'badge-gray';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${tournamentId}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Tournament
      </Link>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Matches</h1>
          <p className="text-gray-600">{tournament?.name}</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input w-auto"
        >
          <option value="all">All Matches</option>
          <option value="scheduled">Upcoming</option>
          <option value="live">Live</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card animate-pulse p-6">
              <div className="h-20 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : filteredMatches.length > 0 ? (
        <div className="space-y-4">
          {filteredMatches.map((match) => (
            <Link
              key={match._id}
              to={`/matches/${match._id}`}
              className="card p-6 block hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-8">
                  <span className="text-sm text-gray-500 w-16">Match {match.matchNumber}</span>
                  
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="font-semibold">{match.team1?.name}</p>
                      {match.status === 'completed' && match.innings1 && (
                        <p className="text-sm text-gray-600">
                          {match.innings1.totalRuns}/{match.innings1.totalWickets}
                        </p>
                      )}
                    </div>
                    
                    <span className="text-gray-400 font-medium">vs</span>
                    
                    <div>
                      <p className="font-semibold">{match.team2?.name}</p>
                      {match.status === 'completed' && match.innings2 && (
                        <p className="text-sm text-gray-600">
                          {match.innings2.totalRuns}/{match.innings2.totalWickets}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className={`badge ${getStatusBadge(match.status)}`}>
                    {match.status === 'live' && <span className="live-indicator mr-1" />}
                    {match.status}
                  </span>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(match.scheduledDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short'
                    })}
                  </p>
                </div>
              </div>
              
              {match.result?.description && (
                <p className="text-sm text-green-600 mt-3 pt-3 border-t">
                  {match.result.winner?.name} won by {match.result.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No matches found</h3>
        </div>
      )}
    </div>
  );
};

export default MatchesPage;
