import { motion } from 'framer-motion';

export default function AuctionStateStrip({ auction, tournament }) {
  if (!auction) return null;

  const stats = auction?.stats || {};
  const status = auction?.status || 'pending';

  // Prefer stats from backend (kept in sync server-side), fallback to players array
  const totalPlayers =
    typeof stats.totalPlayers === 'number'
      ? stats.totalPlayers
      : auction?.players?.length || 0;

  const soldCount =
    typeof stats.soldPlayers === 'number'
      ? stats.soldPlayers
      : auction?.players?.filter?.((p) => p.status === 'sold' || p.sold)?.length || 0;

  const unsoldCount =
    typeof stats.unsoldPlayers === 'number'
      ? stats.unsoldPlayers
      : auction?.players?.filter?.((p) => p.status === 'unsold')?.length || 0;

  const completedCount = soldCount + unsoldCount;

  // Approximate current player index from stats so OBS/overlay matches admin stats
  const playerIndex =
    completedCount + (auction?.currentPlayer ? 1 : 0) > 0
      ? completedCount + (auction?.currentPlayer ? 1 : 0) - 1
      : 0;

  // Get status display
  const getStatusDisplay = () => {
    switch (status) {
      case 'live':
      case 'active':
        return { text: '🔴 LIVE', color: 'text-red-500' };
      case 'paused':
        return { text: '⏸️ PAUSED', color: 'text-amber-500' };
      case 'completed':
        return { text: '✅ COMPLETED', color: 'text-green-500' };
      default:
        return { text: '⏳ AWAITING', color: 'text-gray-400' };
    }
  };

  const statusDisplay = getStatusDisplay();

  return (
    <motion.div
      className="auction-state-strip"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Left: Tournament Info */}
      <div className="state-section state-left">
        <div className="state-label">TOURNAMENT</div>
        <div className="state-value">{tournament?.name || 'AUCTION'}</div>
      </div>

      {/* Center: Auction Progress */}
      <div className="state-section state-center">
        <div className="state-status">
          <span className={statusDisplay.color}>{statusDisplay.text}</span>
        </div>
        <div className="state-progress">
          <span className="progress-number">{playerIndex + 1}</span>
          <span className="progress-separator">/</span>
          <span className="progress-total">{totalPlayers}</span>
          <span className="progress-label">PLAYERS</span>
        </div>
      </div>

      {/* Right: Stats */}
      <div className="state-section state-right">
        <div className="state-stat">
          <span className="stat-label">SOLD</span>
          <span className="stat-value">{soldCount}</span>
        </div>
        <div className="state-divider">|</div>
        <div className="state-stat">
          <span className="stat-label">REMAINING</span>
          <span className="stat-value">{totalPlayers - soldCount}</span>
        </div>
      </div>
    </motion.div>
  );
}
