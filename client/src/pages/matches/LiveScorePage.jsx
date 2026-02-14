import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { matchAPI, teamAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PlayerCard from '../../components/PlayerCard';
import ScoreCardOverlay from '../overlay/ScoreCardOverlay';

const LiveScorePage = () => {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const { joinMatch, leaveMatch, on, off } = useSocket();
  const [anim, setAnim] = useState({ boundary: false, wicket: false, over: false });
  const [squads, setSquads] = useState({ team1: [], team2: [] });
  const [showScoreOverlay, setShowScoreOverlay] = useState(false);

  useEffect(() => {
    fetchMatch();
    joinMatch(id);

    on('match:ball', handleBallUpdate);
    on('match:wicket', handleWicketUpdate);
    on('match:innings_break', handleInningsBreak);
    on('match:completed', handleMatchComplete);
    on('match:over_complete', handleOver);
    on('match:best_batsman', handleBest);

    return () => {
      leaveMatch(id);
      off('match:ball', handleBallUpdate);
      off('match:wicket', handleWicketUpdate);
      off('match:innings_break', handleInningsBreak);
      off('match:completed', handleMatchComplete);
      off('match:over_complete', handleOver);
      off('match:best_batsman', handleBest);
    };
  }, [id]);

  const fetchMatch = async () => {
    try {
      const response = await matchAPI.getLive(id);
      setMatch(response.data.data);
      // fetch full squads for both teams (for viewer squads + bench)
      try {
        const t1 = response.data.data.team1?._id || response.data.data.team1;
        const t2 = response.data.data.team2?._id || response.data.data.team2;
        if (t1) {
          const s1 = await teamAPI.getSquad(t1).catch(() => ({ data: { data: [] } }));
          setSquads(prev => ({ ...prev, team1: s1.data.data || [] }));
        }
        if (t2) {
          const s2 = await teamAPI.getSquad(t2).catch(() => ({ data: { data: [] } }));
          setSquads(prev => ({ ...prev, team2: s2.data.data || [] }));
        }
      } catch (err) { /* ignore squad errors */ }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBallUpdate = (data) => {
    // trigger animations
    if (data.ball?.isSix || data.ball?.isFour) {
      setAnim(a => ({ ...a, boundary: true }));
      setTimeout(() => setAnim(a => ({ ...a, boundary: false })), 900);
    }
    setMatch(prev => ({ ...prev, ...data }));
  };

  const handleWicketUpdate = (data) => {
    setAnim(a => ({ ...a, wicket: true }));
    setTimeout(() => setAnim(a => ({ ...a, wicket: false })), 1000);
    setMatch(prev => ({ ...prev, ...data }));
  };

  const handleInningsBreak = (data) => {
    fetchMatch();
  };

  const handleMatchComplete = (data) => {
    fetchMatch();
  };

  const handleOver = (data) => {
    setAnim(a => ({ ...a, over: true }));
    setTimeout(() => setAnim(a => ({ ...a, over: false })), 1200);
    setMatch(prev => ({ ...prev, ...data }));
  };

  const handleBest = (data) => {
    setMatch(prev => ({ ...prev, bestBatsman: data.bestBatsman }));
  };

  const bestBatsman = () => {
    const innings = match?.currentInnings === 1 ? match?.innings1 : match?.innings2;
    if (!innings?.batting) return null;
    return innings.batting.reduce((best, b) => {
      if (!best || (b.runs || 0) > (best.runs || 0)) return b;
      return best;
    }, null);
  };

  const matchSituation = () => {
    if (!match) return '';
    // simple heuristic: compare runRate vs required (if chasing)
    if (match.target?.runs) {
      const innings = match.currentInnings === 2 ? match.innings2 : match.innings1;
      const rr = innings?.runRate || 0;
      const req = match.requiredRunRate || 0;
      if (req === 0) return 'Even';
      if (rr >= req) return 'Batting in control';
      if (req > rr && req - rr < 2) return 'Close contest';
      return 'Bowling in control';
    }
    // if lead > 50 runs, batting in control
    const lead = (match.innings1Score?.runs || 0) - (match.innings2Score?.runs || 0);
    if (Math.abs(lead) > 50) return lead > 0 ? 'Team1 in control' : 'Team2 in control';
    return 'Even contest';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Score Card Overlay */}
      {showScoreOverlay && <ScoreCardOverlay matchId={id} />}

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Live indicator */}
        <div className="text-center mb-8 flex items-center justify-center gap-4">
          <span className="live-indicator bg-red-600 px-4 py-2 rounded-full text-sm font-semibold">
            LIVE
          </span>
          <button
            onClick={() => setShowScoreOverlay(!showScoreOverlay)}
            className={`px-6 py-2 rounded-lg font-semibold transition-all ${
              showScoreOverlay
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-700 hover:bg-gray-600 text-white'
            }`}
          >
            {showScoreOverlay ? '✓ Overlay ON' : 'Overlay OFF'}
          </button>
        </div>

        {/* Teams */}
        <div className="flex items-center justify-center space-x-8 mb-8">
          <div className="text-center">
            {match?.team1?.logo && <img src={match.team1.logo} alt="" className="w-16 h-16 mx-auto mb-2" />}
            <p className="font-bold text-xl">{match?.team1?.shortName}</p>
            {match?.innings1Score && (
              <p className="text-3xl font-bold mt-2">
                {match.innings1Score.runs}/{match.innings1Score.wickets}
                <span className="text-lg text-gray-400 ml-2">({match.innings1Score.overs})</span>
              </p>
            )}
          </div>

          <div className="text-4xl text-gray-500">vs</div>

          <div className="text-center">
            {match?.team2?.logo && <img src={match.team2.logo} alt="" className="w-16 h-16 mx-auto mb-2" />}
            <p className="font-bold text-xl">{match?.team2?.shortName}</p>
            {match?.innings2Score && (
              <p className="text-3xl font-bold mt-2">
                {match.innings2Score.runs}/{match.innings2Score.wickets}
                <span className="text-lg text-gray-400 ml-2">({match.innings2Score.overs})</span>
              </p>
            )}
          </div>
        </div>

        {/* Current Score */}
        {match?.currentScore && (
          <div className="card bg-gray-800 p-6 text-center mb-8">
            {anim.boundary && <div className="anim-boundary absolute left-1/2 -translate-x-1/2 -translate-y-12 z-40"><div className="px-4 py-2 rounded-full bg-blue-600 text-white font-bold">BOUNDARY</div></div>}
            {anim.wicket && <div className="anim-wicket absolute left-1/2 -translate-x-1/2 -translate-y-12 z-40"><div className="px-4 py-2 rounded-full bg-red-600 text-white font-bold">WICKET</div></div>}
            {anim.over && <div className="anim-over absolute right-8 top-8 rounded-lg p-2 bg-indigo-50/10 text-indigo-300">OVER</div>}

            <p className="score-display text-6xl mb-2">
              {match.currentScore.runs}/{match.currentScore.wickets}
            </p>
            <p className="over-display text-xl text-gray-400">
              Overs: {match.currentScore.overs}
            </p>
            <p className="text-gray-400 mt-2">
              Run Rate: {match.currentScore.runRate}
            </p>
          </div>
        )}

        {/* Match Situation */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-400">Situation: <span className="font-semibold text-white">{matchSituation()}</span></div>
          <div className="text-sm text-gray-400">Best: <span className="font-semibold text-white">{bestBatsman()?.player?.name || bestBatsman()?.player?.name || (bestBatsman()?.player ? 'Player' : '')}</span></div>
        </div>

        {/* Target */}
        {match?.target && (
          <div className="card bg-yellow-900/30 p-4 text-center mb-8">
            <p className="text-yellow-400">
              Target: <span className="font-bold text-2xl">{match.target.runs}</span> runs
            </p>
            {match.requiredRunRate && (
              <p className="text-yellow-400/80 text-sm">
                Required RR: {match.requiredRunRate}
              </p>
            )}
          </div>
        )}

        {/* Recent Balls */}
        {match?.recentBalls && match.recentBalls.length > 0 && (
          <div className="card bg-gray-800 p-4">
            <p className="text-sm text-gray-400 mb-2">This Over</p>
            <div className="flex justify-center space-x-2">
              {match.recentBalls.map((ball, i) => (
                <div
                  key={i}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    ball.isWicket ? 'bg-red-600' :
                    ball.runs === 4 ? 'bg-blue-600' :
                    ball.runs === 6 ? 'bg-green-600' :
                    ball.runs === 0 ? 'bg-gray-600' : 'bg-gray-500'
                  }`}
                >
                  {ball.isWicket ? 'W' : ball.runs}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fall of wickets */}
        {((match?.innings1?.fallOfWickets && match.innings1.fallOfWickets.length) || (match?.innings2?.fallOfWickets && match.innings2.fallOfWickets.length)) && (
          <div className="card bg-gray-800 p-4 mt-6">
            <p className="text-sm text-gray-400 mb-2">Fall of Wickets</p>
            <div className="flex flex-wrap gap-3">
              {(match.innings1?.fallOfWickets || []).concat(match.innings2?.fallOfWickets || []).map((f, idx) => (
                <div key={idx} className="px-3 py-2 bg-gray-700 rounded text-sm">
                  {f.runs}/{f.wicketNumber} ({f.overs})
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Squads */}
        <div className="grid md:grid-cols-2 gap-8 mt-8">
          <div>
            <h3 className="text-xl font-bold mb-6">{match?.team1?.shortName} Squad</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {squads.team1.map(p => {
                const isPlaying = match?.playingXI?.team1?.some(id => id === p._id || id === p._id.toString());
                return (
                  <div key={p._id} className={`relative ${isPlaying ? 'ring-2 ring-yellow-400' : ''}`}>
                    <PlayerCard 
                      player={p}
                      variant="compact"
                      teamLogo={match?.team1?.logo}
                      showRole={true}
                    />
                    {isPlaying && <span className="absolute top-2 right-2 badge badge-warning text-xs">Playing XI</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold mb-6">{match?.team2?.shortName} Squad</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {squads.team2.map(p => {
                const isPlaying = match?.playingXI?.team2?.some(id => id === p._id || id === p._id.toString());
                return (
                  <div key={p._id} className={`relative ${isPlaying ? 'ring-2 ring-yellow-400' : ''}`}>
                    <PlayerCard 
                      player={p}
                      variant="compact"
                      teamLogo={match?.team2?.logo}
                      showRole={true}
                    />
                    {isPlaying && <span className="absolute top-2 right-2 badge badge-warning text-xs">Playing XI</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveScorePage;
