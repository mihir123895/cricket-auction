import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tournamentAPI } from '../../services/api';
import { ChevronLeft, Award, Trophy } from 'lucide-react';

const AwardsPage = () => {
  const { id } = useParams();
  const [awards, setAwards] = useState(null);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [tournamentRes, awardsRes] = await Promise.all([
        tournamentAPI.getById(id),
        tournamentAPI.getAwards(id)
      ]);
      setTournament(tournamentRes.data.data);
      setAwards(awardsRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const AwardCard = ({ title, emoji, player, stat, statLabel, bgColor }) => (
    <div className={`card p-6 ${bgColor}`}>
      <div className="text-center">
        <span className="text-4xl mb-4 block">{emoji}</span>
        <h3 className="font-semibold text-lg mb-4">{title}</h3>
        {player ? (
          <Link to={`/players/${player._id}`} className="block hover:opacity-80">
            {player.photo ? (
              <img src={player.photo} alt={player.name} className="w-20 h-20 rounded-full mx-auto mb-3 object-cover" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-white/50 mx-auto mb-3 flex items-center justify-center text-2xl font-bold">
                {player.name?.charAt(0)}
              </div>
            )}
            <p className="font-bold text-xl">{player.name}</p>
            <p className="text-sm opacity-80">{player.team?.name}</p>
            {stat !== undefined && (
              <p className="mt-2 text-2xl font-bold">{stat} <span className="text-sm font-normal">{statLabel}</span></p>
            )}
          </Link>
        ) : (
          <p className="text-gray-500">To be announced</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${id}`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Tournament
      </Link>

      <h1 className="text-3xl font-bold mb-2">Awards</h1>
      <p className="text-gray-600 mb-8">{tournament?.name}</p>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse p-6">
              <div className="h-48 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <AwardCard
            title="Orange Cap"
            emoji="🧢"
            player={awards?.orangeCap?.player}
            stat={awards?.orangeCap?.runs}
            statLabel="runs"
            bgColor="bg-gradient-to-br from-orange-100 to-orange-200"
          />
          <AwardCard
            title="Purple Cap"
            emoji="🎳"
            player={awards?.purpleCap?.player}
            stat={awards?.purpleCap?.wickets}
            statLabel="wickets"
            bgColor="bg-gradient-to-br from-purple-100 to-purple-200"
          />
          <AwardCard
            title="MVP"
            emoji="⭐"
            player={awards?.mvp?.player}
            stat={awards?.mvp?.points}
            statLabel="points"
            bgColor="bg-gradient-to-br from-yellow-100 to-yellow-200"
          />
          <AwardCard
            title="Best Economy"
            emoji="🎯"
            player={awards?.bestEconomy?.player}
            stat={awards?.bestEconomy?.economy?.toFixed(2)}
            statLabel="econ"
            bgColor="bg-gradient-to-br from-green-100 to-green-200"
          />
        </div>
      )}
    </div>
  );
};

export default AwardsPage;
