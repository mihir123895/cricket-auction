import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teamAPI, tournamentAPI } from '../../services/api';
import { ChevronLeft, Users } from 'lucide-react';

const TeamsPage = () => {
  const { tournamentId } = useParams();
  const [teams, setTeams] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [tournamentId]);

  const fetchData = async () => {
    try {
      const [tournamentRes, teamsRes] = await Promise.all([
        tournamentAPI.getById(tournamentId),
        teamAPI.getByTournament(tournamentId)
      ]);
      setTournament(tournamentRes.data.data);
      setTeams(teamsRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${tournamentId}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />Back to Tournament
      </Link>
      <h1 className="text-3xl font-bold mb-2">Teams</h1>
      <p className="text-gray-600 mb-8">{tournament?.name}</p>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <div key={i} className="card animate-pulse h-48" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team) => (
            <Link key={team._id} to={`/teams/${team._id}`} className="card hover:shadow-lg transition-shadow">
              <div className="h-32 flex items-center justify-center" style={{ backgroundColor: team.primaryColor + '20' }}>
                {team.logo ? (
                  <img src={team.logo} alt={team.name} className="h-20 w-20 object-contain" />
                ) : (
                  <span className="text-4xl font-bold" style={{ color: team.primaryColor }}>{team.shortName}</span>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg">{team.name}</h3>
                <div className="flex items-center justify-between mt-2 text-sm text-gray-500">
                  <span className="flex items-center"><Users className="w-4 h-4 mr-1" />{team.squad?.length || 0} players</span>
                  <span>{team.shortName}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamsPage;
