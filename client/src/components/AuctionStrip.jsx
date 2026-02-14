import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

export default function AuctionStrip({ bid, player, team, tournament, status }) {
  const [animatedBid, setAnimatedBid] = useState(bid);

  useEffect(() => setAnimatedBid(bid), [bid]);

  const isSold = status?.toString().startsWith('sold');
  const isUnsold = status?.toString().startsWith('unsold');

  // Debug status changes (helps verify OBS socket + state flow)
  useEffect(() => {
    // This will appear in browser devtools console (including OBS browser)
    console.log('[AuctionStrip] STATUS CHANGED:', status);
  }, [status]);

  return (
    <div className="auction-strip-container">
      {/* LEFT SIDE SOLD GIF */}
      {isSold && (
        <motion.div
          className="sold-gif-left"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <img src="/sold.gif" alt="sold" />
        </motion.div>
      )}

      {/* LEFT SIDE UNSOLD GIF */}
      {isUnsold && (
        <motion.div
          className="unsold-gif-left"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <img src="/sold.gif" alt="unsold" style={{ filter: 'grayscale(1) opacity(0.6)' }} />
        </motion.div>
      )}

      <motion.div
        key={status || 'idle'}
        className={`auction-strip-layout ${isSold ? 'anim-player-sold' : ''} ${isUnsold ? 'anim-player-unsold' : ''}`}
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        {/* LEFT SECTION: PLAYER CIRCLE + DETAILS RECTANGLE */}
        <motion.div className="circle-section player-photo-circle">
          <img src={player?.photo || '/player.png'} alt={player?.name || 'player'} />
        </motion.div>

        <motion.div className="rect-section player-details-rect">
          <div className="player-name">{player?.name || 'PLAYER NAME'}</div>
          <div className="player-meta">
            <span className="player-age">{player?.age ? `${player.age}Y` : '—'}</span>
            <span className="separator">•</span>
            <span className="player-role">{player?.role || 'ROLE'}</span>
          </div>
          <div className="player-category">{player?.location || 'LOCATION'}</div>
          <div className="base-price">
            <span className="label">BASE PRICE</span>
            <span className="value">{player?.basePrice ? `₹${Math.round(player.basePrice/100000)}L` : '—'}</span>
          </div>
        </motion.div>

        {/* CENTER: TOURNAMENT LOGO */}
        <motion.div className="circle-section tournament-logo-circle">
          <img src={tournament?.banner || tournament?.logo || '/tournament.png'} alt={tournament?.name || 'tournament'} />
        </motion.div>

        {/* RIGHT SECTION: BID RECTANGLE + TEAM CIRCLE */}
        <motion.div className="rect-section bid-info-rect">
          <div className="bid-label">CURRENT BID</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={animatedBid}
              className="bid-amount"
              initial={{ y: -15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 15, opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {animatedBid ? `₹${Math.round(animatedBid/100000)}L` : '—'}
            </motion.div>
          </AnimatePresence>
          <div className="bidding-team-name">{team?.name || 'AWAITING BID'}</div>
        </motion.div>

        <motion.div className="circle-section team-logo-circle">
          <img src={team?.logo || '/team.png'} alt={team?.name || 'team'} />
        </motion.div>
      </motion.div>

      {/* RIGHT SIDE SOLD GIF */}
      {isSold && (
        <motion.div
          className="sold-gif-right"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <img src="/sold.gif" alt="sold" />
        </motion.div>
      )}

      {/* RIGHT SIDE UNSOLD GIF */}
      {isUnsold && (
        <motion.div
          className="unsold-gif-right"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <img src="/sold.gif" alt="unsold" style={{ filter: 'grayscale(1) opacity(0.6)', transform: 'scaleX(-1)' }} />
        </motion.div>
      )}
    </div>
  );
}
