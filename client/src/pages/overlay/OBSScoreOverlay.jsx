import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import { matchAPI } from '../../services/api';
import './obs.css';

const OBSScoreOverlay = () => {
  const { id } = useParams();
  const { joinMatch, leaveMatch, on, off } = useSocket();
  const [state, setState] = useState({
    team1: null,
    team2: null,
    currentScore: null,
    striker: null,
    nonStriker: null,
    bowler: null,
    bestBatsman: null,
    anim: { boundary: false, wicket: false, over: false }
  });

  useEffect(() => {
    joinMatch(id);

    // initial load
    (async () => {
      try {
        const res = await matchAPI.getLive(id);
        const m = res.data.data;
        setState(s => ({ ...s, team1: m.team1, team2: m.team2, currentScore: m.currentScore, striker: m.striker, nonStriker: m.nonStriker, bowler: m.currentBowler, bestBatsman: m.bestBatsman }));
      } catch (err) { /* ignore */ }
    })();

    const ball = (d) => {
      if (d.ball?.isSix || d.ball?.isFour) {
        setState(s => ({ ...s, anim: { ...s.anim, boundary: true } }));
        setTimeout(() => setState(s => ({ ...s, anim: { ...s.anim, boundary: false } })), 900);
      }
      setState(s => ({ ...s, currentScore: d.score, striker: d.striker, bowler: d.bowler }));
    };

    const wicket = (d) => {
      setState(s => ({ ...s, anim: { ...s.anim, wicket: true }, currentScore: d.score }));
      setTimeout(() => setState(s => ({ ...s, anim: { ...s.anim, wicket: false } })), 1000);
    };

    const best = (d) => {
      setState(s => ({ ...s, bestBatsman: d.bestBatsman }));
    };

    const over = (d) => {
      setState(s => ({ ...s, anim: { ...s.anim, over: true } }));
      setTimeout(() => setState(s => ({ ...s, anim: { ...s.anim, over: false } })), 1200);
    };

    on('match:ball', ball);
    on('match:wicket', wicket);
    on('match:best_batsman', best);
    on('match:over_complete', over);
    on('match:strike_change', (d) => setState(s => ({ ...s, striker: d.striker, nonStriker: d.nonStriker })));
    on('match:bowler_change', (d) => setState(s => ({ ...s, bowler: d.player })));
    on('match:new_batsman', (d) => setState(s => ({ ...s, striker: d.player })));

    return () => {
      leaveMatch(id);
      off('match:ball', ball);
      off('match:wicket', wicket);
      off('match:best_batsman', best);
      off('match:over_complete', over);
      off('match:strike_change');
    };
  }, [id]);

  // Minimal broadcast strip
  return (
    <div className="obs-overlay" style={{ background: 'transparent', color: 'white', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="obs-strip max-w-full">
        <div className="team">
          {state.team1?.logo && <img src={state.team1.logo} alt="" className="team-logo" />}
          <div className="team-name">{state.team1?.shortName || ''}</div>
        </div>

        <div className="score">
          <div className={`score-main ${state.anim.boundary ? 'anim-boundary' : ''} ${state.anim.wicket ? 'anim-wicket' : ''}`}>
            <div className="runs">{state.currentScore?.runs || '--'}</div>
            <div className="rw">{state.currentScore?.wickets || '-'} &nbsp; ({state.currentScore?.overs || '--'})</div>
          </div>
          <div className="small-info">
            <div className="batsmen">{state.striker?.player?.name || ''} ↑ {state.nonStriker?.player?.name || ''}</div>
            <div className="bowler">{state.bowler?.player?.name || ''}</div>
          </div>
        </div>

        <div className="team team-right">
          {state.team2?.logo && <img src={state.team2.logo} alt="" className="team-logo" />}
          <div className="team-name">{state.team2?.shortName || ''}</div>
        </div>
      </div>

      <div className="obs-bottom">
        <div className={`best ${state.bestBatsman ? 'highlight' : ''}`}>Best: {state.bestBatsman?.player?.name || '--'}</div>
      </div>
    </div>
  );
};

export default OBSScoreOverlay;
