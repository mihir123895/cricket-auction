import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { matchAPI } from '../../services/api';
import { ChevronLeft, Clock, MapPin, Award } from 'lucide-react';

const MatchDetailPage = () => {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeInnings, setActiveInnings] = useState(1);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [matchRes, scorecardRes] = await Promise.all([
        matchAPI.getById(id),
        matchAPI.getScorecard(id)
      ]);
      setMatch(matchRes.data.data);
      setScorecard(scorecardRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded-xl mb-8" />
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!match) return <div className="text-center py-16">Match not found</div>;

  const innings = activeInnings === 1 ? scorecard?.innings1 : scorecard?.innings2;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to={`/tournaments/${match.tournament?._id}/matches`} className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Matches
      </Link>

      {/* Match Header */}
      <div className="card mb-6">
        <div className="p-6 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-t-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-primary-200 text-sm">Match {match.matchNumber}</p>
              <h1 className="text-2xl font-bold mt-1">
                {match.team1?.name} vs {match.team2?.name}
              </h1>
            </div>
            {match.status === 'live' && (
              <span className="live-indicator bg-red-500 px-3 py-1 rounded-full text-sm font-medium mt-2 md:mt-0">
                LIVE
              </span>
            )}
          </div>
        </div>
        
        <div className="p-6">
          <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-6">
            <span className="flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              {new Date(match.scheduledDate).toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </span>
            {match.venue?.name && (
              <span className="flex items-center">
                <MapPin className="w-4 h-4 mr-2" />
                {match.venue.name}
              </span>
            )}
          </div>

          {/* Score Summary */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className={`p-4 rounded-lg ${match.result?.winner?._id === match.team1?._id ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {match.team1?.logo && <img src={match.team1.logo} alt="" className="w-10 h-10 mr-3" />}
                  <p className="font-semibold text-lg">{match.team1?.name}</p>
                </div>
                {scorecard?.innings1 && match.innings1?.battingTeam === match.team1?._id && (
                  <p className="text-2xl font-bold">{scorecard.innings1.totalRuns}/{scorecard.innings1.totalWickets}</p>
                )}
                {scorecard?.innings2 && match.innings2?.battingTeam === match.team1?._id && (
                  <p className="text-2xl font-bold">{scorecard.innings2.totalRuns}/{scorecard.innings2.totalWickets}</p>
                )}
              </div>
            </div>
            
            <div className={`p-4 rounded-lg ${match.result?.winner?._id === match.team2?._id ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {match.team2?.logo && <img src={match.team2.logo} alt="" className="w-10 h-10 mr-3" />}
                  <p className="font-semibold text-lg">{match.team2?.name}</p>
                </div>
                {scorecard?.innings1 && match.innings1?.battingTeam === match.team2?._id && (
                  <p className="text-2xl font-bold">{scorecard.innings1.totalRuns}/{scorecard.innings1.totalWickets}</p>
                )}
                {scorecard?.innings2 && match.innings2?.battingTeam === match.team2?._id && (
                  <p className="text-2xl font-bold">{scorecard.innings2.totalRuns}/{scorecard.innings2.totalWickets}</p>
                )}
              </div>
            </div>
          </div>

          {match.result?.description && (
            <div className="mt-4 p-3 bg-green-100 rounded-lg text-center text-green-800 font-medium">
              {match.result.winner?.name} won by {match.result.description}
            </div>
          )}

          {match.manOfTheMatch?.player && (
            <div className="mt-4 p-3 bg-yellow-50 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-yellow-600 mr-2" />
              <span className="text-yellow-800">
                Man of the Match: <strong>{match.manOfTheMatch.player.name}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Scorecard */}
      {(scorecard?.innings1 || scorecard?.innings2) && (
        <div className="card">
          <div className="border-b">
            <div className="flex">
              <button
                onClick={() => setActiveInnings(1)}
                className={`px-6 py-3 font-medium ${activeInnings === 1 ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500'}`}
              >
                1st Innings
              </button>
              {scorecard?.innings2 && (
                <button
                  onClick={() => setActiveInnings(2)}
                  className={`px-6 py-3 font-medium ${activeInnings === 2 ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500'}`}
                >
                  2nd Innings
                </button>
              )}
            </div>
          </div>

          {innings && (
            <div className="p-6">
              {/* Batting */}
              <h3 className="font-semibold mb-4">Batting</h3>
              <div className="overflow-x-auto mb-8">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Batsman</th>
                      <th className="text-center">R</th>
                      <th className="text-center">B</th>
                      <th className="text-center">4s</th>
                      <th className="text-center">6s</th>
                      <th className="text-center">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {innings.batting?.map((bat, i) => (
                      <tr key={i}>
                        <td>
                          <Link to={`/players/${bat.player?._id}`} className="hover:text-primary-600">
                            {bat.player?.name}
                          </Link>
                          {bat.dismissal?.description && (
                            <p className="text-xs text-gray-500">{bat.dismissal.description}</p>
                          )}
                        </td>
                        <td className="text-center font-semibold">{bat.runs}</td>
                        <td className="text-center">{bat.balls}</td>
                        <td className="text-center">{bat.fours}</td>
                        <td className="text-center">{bat.sixes}</td>
                        <td className="text-center">{bat.strikeRate?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bowling */}
              <h3 className="font-semibold mb-4">Bowling</h3>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Bowler</th>
                      <th className="text-center">O</th>
                      <th className="text-center">M</th>
                      <th className="text-center">R</th>
                      <th className="text-center">W</th>
                      <th className="text-center">Econ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {innings.bowling?.map((bowl, i) => (
                      <tr key={i}>
                        <td>
                          <Link to={`/players/${bowl.player?._id}`} className="hover:text-primary-600">
                            {bowl.player?.name}
                          </Link>
                        </td>
                        <td className="text-center">{bowl.overs}.{bowl.balls % 6}</td>
                        <td className="text-center">{bowl.maidens}</td>
                        <td className="text-center">{bowl.runs}</td>
                        <td className="text-center font-semibold">{bowl.wickets}</td>
                        <td className="text-center">{bowl.economy?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MatchDetailPage;
