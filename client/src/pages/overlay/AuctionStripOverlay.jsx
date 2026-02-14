import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AuctionStrip from '../../components/AuctionStrip';
import AuctionStateStrip from '../../components/AuctionStateStrip';
import FullStripSoldAnimation from '../../components/overlay/FullStripSoldAnimation';
import SoldFullscreen from '../../components/overlay/SoldFullscreen';
import UnsoldFullscreen from '../../components/overlay/UnsoldFullscreen';
import { useAuctionLive } from '../../hooks/useAuctionLive';
import { useSocket } from '../../context/SocketContext';
import './obs.css';

export default function AuctionStripOverlay() {
  const { tournamentId } = useParams();
  const { auction, lastEvent } = useAuctionLive(tournamentId, true); // true = public overlay mode
  const { socket, connected } = useSocket();
  const [mode, setMode] = useState('STRIP');
  const [eventData, setEventData] = useState(null);
  const [stripStatus, setStripStatus] = useState(null);

  useEffect(() => {
    // Make entire page transparent for OBS
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.display = 'flex';
    document.body.style.alignItems = 'flex-end';
    document.body.style.justifyContent = 'center';
    document.body.style.width = '100vw';
    document.body.style.height = '100vh';

    // Emit join auction event
    if (socket && tournamentId) {
      socket.emit('join:auction', tournamentId);
    }

    // Track animation status for sold/unsold
    if (lastEvent === 'sold' || lastEvent === 'unsold') {
      setStripStatus(lastEvent);
      setTimeout(() => setStripStatus(null), 850);
    }

    // SOLD FULLSCREEN EVENT
    const handleSold = (data) => {
      console.log('[Socket] Auction SOLD event received:', data);
      setEventData(data);
      
      // Let strip animation play for 800ms, then switch to fullscreen
      setTimeout(() => {
        setMode('SOLD');
      }, 800);

      // Auto return to strip after 800ms (animation) + 3.5s (fullscreen) = 4.3s
      setTimeout(() => {
        setMode('STRIP');
        setEventData(null);
      }, 4300);
    };

    // UNSOLD FULLSCREEN EVENT
    const handleUnsold = (data) => {
      console.log('[Socket] Auction UNSOLD event received:', data);
      setEventData(data);
      
      // Let strip animation play for 800ms, then switch to fullscreen
      setTimeout(() => {
        setMode('UNSOLD');
      }, 800);

      // Auto return to strip after 800ms (animation) + 3s (fullscreen) = 3.8s
      setTimeout(() => {
        setMode('STRIP');
        setEventData(null);
      }, 3800);
    };

    if (socket) {
      socket.on('auction:sold', handleSold);
      socket.on('auction:unsold', handleUnsold);
    }

    return () => {
      // Cleanup styles
      document.documentElement.style.background = '';
      document.body.style.background = '';
      document.body.style.margin = '';
      document.body.style.padding = '';
      document.body.style.overflow = '';
      document.body.style.display = '';
      document.body.style.alignItems = '';
      document.body.style.justifyContent = '';
      document.body.style.width = '';
      document.body.style.height = '';

      // Emit leave auction event
      if (socket && tournamentId) {
        socket.emit('leave:auction', tournamentId);
        socket.off('auction:sold', handleSold);
        socket.off('auction:unsold', handleUnsold);
      }
    };
  }, [tournamentId, socket, lastEvent]);

  if (!auction?.currentPlayer) {
    return (
      <div style={{ 
        position: 'fixed', 
        inset: 0, 
        background: 'transparent', 
        pointerEvents: 'none' 
      }} />
    );
  }

  // Use short-lived local stripStatus for OBS strip animation (sold/unsold bounce)
  const animationStatus = stripStatus;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', width: '100vw', height: '100vh', overflow: 'visible', pointerEvents: 'none', zIndex: 40 }}>
      {/* STATE STRIP ON TOP */}
      {auction && (
        <motion.div
          key="state"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ position: 'relative', width: '100%', pointerEvents: 'auto', zIndex: 45, top: 0, paddingTop: '10px', overflow: 'visible' }}
        >
          <AuctionStateStrip auction={auction} tournament={auction.tournament} />
        </motion.div>
      )}

      {/* ALWAYS SHOW STRIP (keeps CSS animation running) */}
      {auction?.currentPlayer && (
        <motion.div
          key="strip"
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 80 }}
          transition={{ duration: 0.4 }}
          style={{ position: 'relative', width: '100%', pointerEvents: 'auto', zIndex: 50, bottom: 0, paddingBottom: '10px', overflow: 'visible' }}
        >
          <AuctionStrip
            bid={auction.currentPlayerEntry?.currentBid || auction.currentPlayer.basePrice}
            player={auction.currentPlayer}
            team={auction.currentPlayerEntry?.currentBidder}
            tournament={auction.tournament}
            status={animationStatus}
          />
        </motion.div>
      )}

      {/* FULLSCREEN OVERLAYS (appears on top without removing strip) */}
      <AnimatePresence>
        {/* FULL STRIP SOLD ANIMATION - VERIFICATION MODE */}
        {lastEvent === 'sold' && (
          <FullStripSoldAnimation key="full-strip-sold" />
        )}

        {/* SOLD FULLSCREEN MODE */}
        {mode === 'SOLD' && eventData && (
          <div key="sold" style={{ position: 'fixed', inset: 0, zIndex: 100, pointerEvents: 'auto' }}>
            <SoldFullscreen data={eventData} />
          </div>
        )}

        {/* UNSOLD FULLSCREEN MODE */}
        {mode === 'UNSOLD' && eventData && (
          <div key="unsold" style={{ position: 'fixed', inset: 0, zIndex: 100, pointerEvents: 'auto' }}>
            <UnsoldFullscreen data={eventData} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
