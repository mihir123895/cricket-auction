import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScoreCard from '../../components/ScoreCard';
import { useSocket } from '../../context/SocketContext';

export default function ScoreCardOverlay({ matchId }) {
  const { socket } = useSocket();
  const [matchData, setMatchData] = useState(null);
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    // Make entire page transparent for OBS
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';

    // Fetch match data
    const fetchMatchData = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${baseUrl}/matches/${matchId}`);
        if (res.ok) {
          const data = await res.json();
          setMatchData(data.data);
        }
      } catch (error) {
        console.error('Error fetching match:', error);
      }
    };

    fetchMatchData();

    if (socket && matchId) {
      socket.emit('join:match', matchId);

      // Listen to cricket events
      const handleCricketEvent = (data) => {
        console.log('[Cricket Event]', data);
        setMatchData(data.match || matchData);
        setLastEvent(data.type); // '4', '6', 'out', 'noball', 'wide', 'wicket'

        // Auto clear event after animation
        setTimeout(() => setLastEvent(null), 2000);
      };

      socket.on('cricket:4', handleCricketEvent);
      socket.on('cricket:6', handleCricketEvent);
      socket.on('cricket:out', handleCricketEvent);
      socket.on('cricket:noball', handleCricketEvent);
      socket.on('cricket:wide', handleCricketEvent);
      socket.on('cricket:wicket', handleCricketEvent);
      socket.on('match:update', handleCricketEvent);
    }

    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
      document.body.style.margin = '';
      document.body.style.padding = '';
      document.body.style.overflow = '';

      if (socket && matchId) {
        socket.emit('leave:match', matchId);
        socket.off('cricket:4', handleCricketEvent);
        socket.off('cricket:6', handleCricketEvent);
        socket.off('cricket:out', handleCricketEvent);
        socket.off('cricket:noball', handleCricketEvent);
        socket.off('cricket:wide', handleCricketEvent);
        socket.off('cricket:wicket', handleCricketEvent);
        socket.off('match:update', handleCricketEvent);
      }
    };
  }, [matchId, socket]);

  if (!matchData) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ color: '#fff', fontSize: '18px' }}>Loading match...</div>
      </div>
    );
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'transparent', overflow: 'hidden' }}>
      <AnimatePresence>
        {/* SCORECARD BOTTOM */}
        <motion.div
          key="scorecard"
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 80 }}
          transition={{ duration: 0.4 }}
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100%',
            pointerEvents: 'auto',
            background: 'transparent',
          }}
        >
          <ScoreCard
            batsmanOne={matchData.batsmanOne}
            batsmanTwo={matchData.batsmanTwo}
            bowler={matchData.bowler}
            bowlingTeam={matchData.bowlingTeam}
            battingTeam={matchData.battingTeam}
            score={matchData.score}
            wickets={matchData.wickets}
            overs={matchData.overs}
            target={matchData.target}
            tournament={matchData.tournament}
            lastEvent={lastEvent}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
