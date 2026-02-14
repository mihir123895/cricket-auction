import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import "./ScoreCard.css";

export default function ScoreCard({ 
  batsmanOne, 
  batsmanTwo, 
  bowler, 
  bowlingTeam, 
  battingTeam,
  score,
  wickets,
  overs,
  target,
  tournament,
  lastEvent 
}) {
  const [eventAnimation, setEventAnimation] = useState(null);

  // Trigger animations on cricket events
  useEffect(() => {
    if (lastEvent) {
      setEventAnimation(lastEvent);
      setTimeout(() => setEventAnimation(null), 2000);
    }
  }, [lastEvent]);

  const getEventColor = (event) => {
    switch(event) {
      case '4': return '#FFD700';
      case '6': return '#FF6B00';
      case 'out': return '#FF4444';
      case 'noball': return '#FFB700';
      case 'wide': return '#FF9800';
      case 'wicket': return '#FF3333';
      default: return '#00FF88';
    }
  };

  const getEventEmoji = (event) => {
    switch(event) {
      case '4': return '4️⃣';
      case '6': return '6️⃣';
      case 'out': return '💀';
      case 'noball': return '⚠️';
      case 'wide': return '🎯';
      case 'wicket': return '💥';
      default: return '⭐';
    }
  };

  return (
    <motion.div
      className="scorecard-wrapper"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <div className="scorecard">
        {/* Bowling Team Logo */}
        <div className="team-logo">
          {bowlingTeam?.logo ? (
            <img src={bowlingTeam.logo} alt={bowlingTeam.name} />
          ) : (
            <div className="logo-placeholder">🏏</div>
          )}
        </div>

        {/* Score Info */}
        <div className="score-info">
          <div className="score-top">
            <span className="team-name">{battingTeam?.shortName || 'BAT'}</span>
            <span className="score">
              {score}-{wickets}
            </span>
            <span className="overs">{overs}</span>
          </div>
          {target && (
            <div className="target">
              TARGET {target}
            </div>
          )}
        </div>

        {/* Batsmen */}
        <div className="batsmen">
          {batsmanOne && (
            <motion.div
              className="bat active"
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <span>{batsmanOne.name || 'BATSMAN'}</span>
              <strong>{batsmanOne.runs || 0} ({batsmanOne.balls || 0})</strong>
            </motion.div>
          )}

          {batsmanTwo && (
            <div className="bat">
              <span>{batsmanTwo.name || 'BATSMAN'}</span>
              <strong>{batsmanTwo.runs || 0} ({batsmanTwo.balls || 0})</strong>
            </div>
          )}
        </div>

        {/* Bowler */}
        {bowler && (
          <div className="bowler">
            <div className="bowler-name">{bowler.name || 'BOWLER'}</div>
            <div className="bowler-stats">
              {bowler.wickets || 0}-{bowler.runs || 0} ({bowler.overs || 0})
            </div>
          </div>
        )}

        {/* Tournament */}
        {tournament && (
          <div className="tournament">
            {tournament}
          </div>
        )}

        {/* Batting Team Logo */}
        <div className="team-logo">
          {battingTeam?.logo ? (
            <img src={battingTeam.logo} alt={battingTeam.name} />
          ) : (
            <div className="logo-placeholder">🏏</div>
          )}
        </div>
      </div>

      {/* CRICKET EVENT ANIMATION OVERLAY */}
      {eventAnimation && (
        <motion.div
          className="cricket-event-overlay"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.4 }}
          style={{
            borderColor: getEventColor(eventAnimation),
            boxShadow: `0 0 40px ${getEventColor(eventAnimation)}, inset 0 0 20px ${getEventColor(eventAnimation)}33`,
          }}
        >
          {/* ANIMATED EVENT TEXT */}
          <motion.div
            className="event-content"
            animate={{
              y: [0, -20, 0],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
            }}
            style={{ color: getEventColor(eventAnimation) }}
          >
            <div className="event-emoji" style={{ fontSize: '48px', marginBottom: '8px' }}>
              {getEventEmoji(eventAnimation)}
            </div>
            <div className="event-text" style={{ fontSize: '28px', fontWeight: 900 }}>
              {eventAnimation === '4' && 'FOUR'}
              {eventAnimation === '6' && 'SIX'}
              {eventAnimation === 'out' && 'OUT'}
              {eventAnimation === 'noball' && 'NO BALL'}
              {eventAnimation === 'wide' && 'WIDE'}
              {eventAnimation === 'wicket' && 'WICKET'}
            </div>
          </motion.div>

          {/* BACKGROUND PULSE */}
          <motion.div
            className="event-pulse"
            animate={{
              scale: [1, 1.4, 1],
              opacity: [0.8, 0.3, 0.8],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
            }}
            style={{ background: getEventColor(eventAnimation) }}
          />
        </motion.div>
      )}
    </motion.div>
  );
}
