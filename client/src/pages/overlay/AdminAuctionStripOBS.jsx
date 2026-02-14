import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import AuctionStrip from '../../components/AuctionStrip';
import AuctionStateStrip from '../../components/AuctionStateStrip';
import { useAuctionLive } from '../../hooks/useAuctionLive';
import { useSocket } from '../../context/SocketContext';

export default function AdminAuctionStripOBS() {
  const { tournamentId } = useParams();
  // Use public/overlay mode so OBS doesn't need admin login or auth token
  const { auction } = useAuctionLive(tournamentId, true);
  const { socket, joinAuction, leaveAuction, on, off } = useSocket();
  const [stripStatus, setStripStatus] = useState(null);

  // Make page fully transparent for OBS browser source
  useEffect(() => {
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

    return () => {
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
    };
  }, []);

  // Drive local strip animation status directly from socket events (sold/unsold)
  useEffect(() => {
    if (!socket || !tournamentId) return;

    // Join auction room to receive events
    joinAuction(tournamentId);

    const handleSold = (data) => {
      console.log('[OBS Overlay] SOLD event received:', data);
      // Encode unique id so repeated SOLD events still retrigger animation
      setStripStatus(`sold-${Date.now()}`);
      const timer = setTimeout(() => {
        setStripStatus(null);
      }, 2500);

      return () => clearTimeout(timer);
    };

    const handleUnsold = (data) => {
      console.log('[OBS Overlay] UNSOLD event received:', data);
      setStripStatus(`unsold-${Date.now()}`);
      const timer = setTimeout(() => {
        setStripStatus(null);
      }, 2500);

      return () => clearTimeout(timer);
    };

    on('auction:sold', handleSold);
    on('auction:unsold', handleUnsold);

    return () => {
      off('auction:sold', handleSold);
      off('auction:unsold', handleUnsold);
      leaveAuction(tournamentId);
    };
  }, [socket, tournamentId, joinAuction, leaveAuction, on, off]);

  if (!auction?.currentPlayer) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'transparent',
          pointerEvents: 'none',
        }}
      />
    );
  }

  const status = stripStatus;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100vw',
        height: '100vh',
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      {/* TOP: Auction State Strip */}
      {auction && (
        <motion.div
          key="obs-state-strip"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{
            position: 'relative',
            width: '100%',
            pointerEvents: 'auto',
            zIndex: 45,
            top: 0,
            paddingTop: '10px',
            overflow: 'visible',
          }}
        >
          <AuctionStateStrip auction={auction} tournament={auction.tournament} />
        </motion.div>
      )}

      {/* BOTTOM: Player Auction Strip */}
      <motion.div
        key="admin-strip-obs"
        initial={{ opacity: 0, y: 80 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 80 }}
        transition={{ duration: 0.4 }}
        style={{
          position: 'relative',
          width: '100%',
          pointerEvents: 'auto',
          paddingBottom: '10px',
          overflow: 'visible',
        }}
      >
        <AuctionStrip
          bid={
            auction.currentPlayerEntry?.currentBid ||
            auction.currentPlayer.basePrice
          }
          player={auction.currentPlayer}
          team={auction.currentPlayerEntry?.currentBidder}
          tournament={auction.tournament}
          status={status}
        />
      </motion.div>
    </div>
  );
}

