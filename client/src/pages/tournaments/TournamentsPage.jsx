import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tournamentAPI } from '../../services/api';
import { Trophy, Calendar, Users, Search, Filter } from 'lucide-react';

const TournamentsPage = () => {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchTournaments();
  }, [statusFilter]);

  const fetchTournaments = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const response = await tournamentAPI.getAll(params);
      setTournaments(response.data.data);
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTournaments = tournaments.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    const badges = {
      setup: 'badge-gray',
      auction_live: 'badge-warning',
      matches_live: 'badge-success',
      completed: 'badge-primary'
    };
    return badges[status] || 'badge-gray';
  };

  const getStatusText = (status) => {
    const texts = {
      setup: 'Setup',
      auction_live: 'Auction Live',
      matches_live: 'Matches Live',
      completed: 'Completed'
    };
    return texts[status] || status;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tournaments</h1>
        <p className="text-gray-600 mt-1">Browse all cricket tournaments</p>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tournaments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="">All Status</option>
              <option value="setup">Setup</option>
              <option value="auction_live">Auction Live</option>
              <option value="matches_live">Matches Live</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tournament Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-48 bg-gray-200" />
              <div className="p-5">
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
                <div className="flex gap-4">
                  <div className="h-4 bg-gray-200 rounded w-20" />
                  <div className="h-4 bg-gray-200 rounded w-20" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredTournaments.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTournaments.map((tournament) => (
            <Link
              key={tournament._id}
              to={`/tournaments/${tournament._id}`}
              className="card hover:shadow-lg transition-all duration-200 group"
            >
              <div className="h-48 bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center relative overflow-hidden">
                {tournament.banner ? (
                  <img
                    src={tournament.banner}
                    alt={tournament.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Trophy className="w-20 h-20 text-white/30" />
                )}
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
              </div>
              
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-lg text-gray-900 group-hover:text-primary-600 transition-colors">
                    {tournament.name}
                  </h3>
                  <span className={`badge ${getStatusBadge(tournament.status)}`}>
                    {getStatusText(tournament.status)}
                  </span>
                </div>
                
                <p className="text-sm text-gray-500 mb-4">{tournament.season}</p>
                
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="flex items-center">
                    <Users className="w-4 h-4 mr-1.5" />
                    {tournament.teams?.length || 0} Teams
                  </span>
                  <span className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1.5" />
                    {new Date(tournament.startDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                {tournament.status === 'auction_live' && (
                  <div className="mt-4 pt-4 border-t">
                    <span className="live-indicator text-sm text-red-600 font-medium">
                      Auction in Progress
                    </span>
                  </div>
                )}

                {tournament.status === 'matches_live' && (
                  <div className="mt-4 pt-4 border-t">
                    <span className="live-indicator text-sm text-green-600 font-medium">
                      Tournament in Progress
                    </span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tournaments found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter
              ? 'Try adjusting your search or filter'
              : 'Check back later for upcoming tournaments'}
          </p>
        </div>
      )}
    </div>
  );
};

export default TournamentsPage;
