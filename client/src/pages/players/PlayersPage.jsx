import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { playerAPI, tournamentAPI } from '../../services/api';
import { ChevronLeft, Search, Filter, User } from 'lucide-react';
import PlayerCard from '../../components/PlayerCard';

const PlayersPage = () => {
  const { tournamentId } = useParams();
  const [players, setPlayers] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => { fetchData(); }, [tournamentId, roleFilter]);

  const fetchData = async () => {
    try {
      const params = { limit: 100 };
      if (roleFilter) params.role = roleFilter;
      const [tournamentRes, playersRes] = await Promise.all([
        tournamentAPI.getById(tournamentId),
        playerAPI.getByTournament(tournamentId, params)
      ]);
      setTournament(tournamentRes.data.data);
      setPlayers(playersRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPlayers = players.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${tournamentId}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />Back to Tournament
      </Link>
      <h1 className="text-3xl font-bold mb-2">Players</h1>
      <p className="text-gray-600 mb-6">{tournament?.name}</p>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input type="text" placeholder="Search players..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input sm:w-40">
          <option value="">All Roles</option>
          <option value="BAT">Batsman</option>
          <option value="BOWL">Bowler</option>
          <option value="AR">All-rounder</option>
          <option value="WK">Wicket-keeper</option>
        </select>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => <div key={i} className="card animate-pulse h-80" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredPlayers.map((player) => (
            <Link key={player._id} to={`/players/${player._id}`} className="hover:scale-105 transition-transform">
              <PlayerCard 
                player={player}
                variant="default"
                showLocation={true}
                showRole={true}
                teamLogo={player.team?.logo}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default PlayersPage;
