import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tournamentAPI } from '../../services/api';
import { ChevronLeft, Trophy } from 'lucide-react';

const PointsTablePage = () => {
  const { id } = useParams();
  const [standings, setStandings] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [tournamentRes, standingsRes] = await Promise.all([
        tournamentAPI.getById(id),
        tournamentAPI.getStandings(id)
      ]);
      setTournament(tournamentRes.data.data);
      setStandings(standingsRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${id}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Tournament
      </Link>

      <h1 className="text-3xl font-bold mb-2">Points Table</h1>
      <p className="text-gray-600 mb-8">{tournament?.name}</p>

      {loading ? (
        <div className="card animate-pulse p-8">
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-12">#</th>
                  <th>Team</th>
                  <th className="text-center">P</th>
                  <th className="text-center">W</th>
                  <th className="text-center">L</th>
                  <th className="text-center">T</th>
                  <th className="text-center">NR</th>
                  <th className="text-center">Pts</th>
                  <th className="text-right">NRR</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((team, index) => (
                  <tr key={team._id} className={index < 4 ? 'bg-green-50' : ''}>
                    <td className="font-semibold">{index + 1}</td>
                    <td>
                      <Link to={`/teams/${team._id}`} className="flex items-center hover:text-primary-600">
                        {team.logo ? (
                          <img src={team.logo} alt={team.name} className="w-8 h-8 mr-3 rounded" />
                        ) : (
                          <div 
                            className="w-8 h-8 mr-3 rounded flex items-center justify-center text-xs font-bold"
                            style={{ backgroundColor: team.primaryColor, color: '#fff' }}
                          >
                            {team.shortName}
                          </div>
                        )}
                        <span className="font-medium">{team.name}</span>
                      </Link>
                    </td>
                    <td className="text-center stats-number">{team.stats?.played || 0}</td>
                    <td className="text-center stats-number text-green-600 font-medium">{team.stats?.won || 0}</td>
                    <td className="text-center stats-number text-red-600">{team.stats?.lost || 0}</td>
                    <td className="text-center stats-number">{team.stats?.tied || 0}</td>
                    <td className="text-center stats-number">{team.stats?.noResult || 0}</td>
                    <td className="text-center font-bold text-lg">{team.stats?.points || 0}</td>
                    <td className="text-right stats-number">
                      <span className={team.stats?.netRunRate >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {team.stats?.netRunRate >= 0 ? '+' : ''}{team.stats?.netRunRate?.toFixed(3) || '0.000'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 bg-gray-50 border-t text-sm text-gray-600">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-100 rounded mr-2" />
              <span>Qualified for playoffs</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PointsTablePage;
