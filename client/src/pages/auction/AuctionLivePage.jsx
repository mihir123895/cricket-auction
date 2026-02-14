import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auctionAPI, tournamentAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { ChevronLeft, Users, Pause, Play, Gavel } from 'lucide-react';
import toast from 'react-hot-toast';
import TeamBidderIndicator from '../../components/TeamBidderIndicator';
import TeamBadges from '../../components/TeamBadges';
import TeamBiddingButtons from '../../components/TeamBiddingButtons';

const AuctionLivePage = () => {
  const { tournamentId } = useParams();
  const [auction, setAuction] = useState(null);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [animLogo, setAnimLogo] = useState(null);
  const [soldFlash, setSoldFlash] = useState(false);
  const [unsoldFlash, setUnsoldFlash] = useState(false);
  const [soldAnimation, setSoldAnimation] = useState(null);
  const [bidHistory, setBidHistory] = useState([]);
  const { joinAuction, leaveAuction, on, off } = useSocket();

  useEffect(() => {
    fetchData();
    joinAuction(tournamentId);

    on('auction:next_player', handleNextPlayer);
    on('auction:bid', handleBid);
    on('auction:sold', handleSold);
    on('auction:unsold', handleUnsold);

    return () => {
      leaveAuction(tournamentId);
      off('auction:next_player', handleNextPlayer);
      off('auction:bid', handleBid);
      off('auction:sold', handleSold);
      off('auction:unsold', handleUnsold);
    };
  }, [tournamentId]);

  const fetchData = async () => {
    try {
      const [tournamentRes, auctionRes] = await Promise.all([
        tournamentAPI.getById(tournamentId),
        auctionAPI.get(tournamentId).catch(() => ({ data: { data: null } }))
      ]);
      setTournament(tournamentRes.data.data);
      setAuction(auctionRes.data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNextPlayer = (data) => {
    // Clear sold animation when next player is loaded
    setSoldAnimation(null);
    setAuction(prev => ({ ...prev, currentPlayer: data.player }));
  };
  const handleBid = (data) => {
    setAuction(prev => ({ ...prev, currentPlayerEntry: { ...prev?.currentPlayerEntry, currentBid: data.amount, currentBidder: data.team } }));
    // Add to bid history
    setBidHistory(prev => [{ team: data.team, amount: data.amount, timestamp: new Date() }, ...prev.slice(0, 4)]);
  };
  const handleSold = () => {
    // Capture team and player info for animation
    if (auction?.currentPlayerEntry?.currentBidder && auction?.currentPlayer) {
      setSoldAnimation({
        playerName: auction.currentPlayer.name,
        teamName: auction.currentPlayerEntry.currentBidder.name,
        teamLogo: auction.currentPlayerEntry.currentBidder.logo,
        amount: auction.currentPlayerEntry.currentBid
      });
      // Animation will stay until next player is loaded
    }
    fetchData();
  };
  const handleUnsold = () => fetchData();

  // visual effects
  useEffect(() => {
    const bidListener = (d) => {
      setAnimLogo({ team: d.team, amount: d.amount });
      setTimeout(() => setAnimLogo(null), 900);
    };
    on('auction:bid', bidListener);
    const soldListener = () => { setSoldFlash(true); setTimeout(() => setSoldFlash(false), 1000); };
    on('auction:sold', soldListener);
    const unsoldListener = () => { setUnsoldFlash(true); setTimeout(() => setUnsoldFlash(false), 1000); };
    on('auction:unsold', unsoldListener);
    return () => { 
      off('auction:bid', bidListener); 
      off('auction:sold', soldListener);
      off('auction:unsold', unsoldListener);
    };
  }, []);

  const handleAutoBid = async (teamId) => {
    try {
      await auctionAPI.placeAutomaticBid(tournamentId, teamId);
      toast.success('Automatic bid placed! 🏏');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to place automatic bid');
    }
  };

  const formatPrice = (amount) => {
    if (!amount) return '₹0';
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
    return `₹${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!auction || auction.status === 'not_started') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <Gavel className="w-20 h-20 text-gray-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Auction Not Started</h2>
        <p className="text-gray-600 mb-6">The auction for this tournament hasn't started yet.</p>
        <Link to={`/tournaments/${tournamentId}`} className="btn btn-primary">
          Back to Tournament
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white relative">
      {/* Live Bidding Team Badge - Top Left */}
      {auction.status === 'live' && auction.currentPlayerEntry?.currentBidder && (
        <TeamBidderIndicator 
          team={auction.currentPlayerEntry.currentBidder}
          position="fixed-top-left"
          label="Now Bidding"
          showPrice={formatPrice(auction.currentPlayerEntry?.currentBid)}
        />
      )}

      {/* Bidding History - Top Right */}
      {auction.status === 'live' && bidHistory.length > 0 && (
        <div className="fixed top-24 right-4 z-50 w-72">
          <div className="bg-gray-800/95 border-2 border-purple-400 rounded-lg p-4 shadow-lg backdrop-blur-sm">
            <h4 className="text-sm font-bold text-purple-300 mb-3 uppercase">Recent Bids</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {bidHistory.map((bid, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm bg-gray-700/50 p-2 rounded">
                  <div className="flex items-center gap-2">
                    {bid.team.logo && (
                      <img src={bid.team.logo} alt="" className="w-6 h-6 rounded" />
                    )}
                    <span className="font-medium text-white">{bid.team.shortName}</span>
                  </div>
                  <span className="text-green-400 font-bold">{formatPrice(bid.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to={`/tournaments/${tournamentId}`} className="flex items-center text-gray-400 hover:text-white">
            <ChevronLeft className="w-5 h-5 mr-1" />
            {tournament?.name}
          </Link>
          <div className="flex items-center space-x-2">
            {auction.status === 'live' && (
              <span className="live-indicator bg-red-600 px-3 py-1 rounded-full text-sm font-medium">
                LIVE
              </span>
            )}
            {auction.status === 'paused' && (
              <span className="badge bg-yellow-600 px-3 py-1 rounded-full text-sm font-medium">
                PAUSED
              </span>
            )}
            {auction.status === 'completed' && (
              <span className="badge bg-green-600 px-3 py-1 rounded-full text-sm font-medium">
                COMPLETED
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Team Badges - All Participating Teams */}
        {auction.currentPlayer && tournament?.teams && (
          <div className="mb-8 pb-8 border-b border-gray-700">
            <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 text-center">Participating Teams</h3>
            <TeamBadges 
              teams={tournament.teams} 
              activeTeamId={auction.currentPlayerEntry?.currentBidder?._id}
            />
          </div>
        )}

        {/* Sold Animation Overlay */}
        {soldAnimation && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm pointer-events-none">
            <div className="anim-sold-text-overlay text-center">
              <div className="mb-6">
                {soldAnimation.teamLogo && (
                  <img 
                    src={soldAnimation.teamLogo} 
                    alt={soldAnimation.teamName}
                    className="w-32 h-32 rounded-full mx-auto object-cover border-8 border-yellow-400 shadow-2xl"
                  />
                )}
              </div>
              <h2 className="text-5xl font-black text-white mb-2 drop-shadow-lg">
                PLAYER SOLD TO
              </h2>
              <h3 className="text-6xl font-black text-yellow-400 drop-shadow-lg">
                {soldAnimation.teamName}
              </h3>
              <p className="text-3xl font-bold text-white mt-4 drop-shadow">
                {soldAnimation.playerName}
              </p>
              <p className="text-2xl font-bold text-green-400 mt-2 drop-shadow">
                @ ₹{(soldAnimation.amount / 100000).toFixed(2)}L
              </p>
            </div>
          </div>
        )}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Current Player */}
          <div className="lg:col-span-2">
            <div className={`card bg-gray-800 p-8 text-center transition-all duration-200 ${soldFlash ? 'anim-player-sold' : ''} ${unsoldFlash ? 'anim-player-unsold' : ''} relative overflow-hidden`}>
              {auction.currentPlayer ? (
                <>
                  {/* Large Player Photo with Glow */}
                  <div className="relative inline-block mx-auto mb-8">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 blur-2xl opacity-40 -m-4"></div>
                    {auction.currentPlayer.photo ? (
                      <img 
                        src={auction.currentPlayer.photo} 
                        alt={auction.currentPlayer.name}
                        className="relative w-56 h-56 rounded-full mx-auto object-cover border-6 border-gray-800 shadow-2xl"
                      />
                    ) : (
                      <div className="relative w-56 h-56 rounded-full mx-auto bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-7xl font-black text-gray-600 border-6 border-gray-800 shadow-2xl">
                        {auction.currentPlayer.name?.charAt(0)}
                      </div>
                    )}
                  </div>
                  
                  {/* Player Name - Much Larger */}
                  <h2 className="text-6xl font-black mb-3 drop-shadow-lg">{auction.currentPlayer.name}</h2>
                  
                  {/* Location - Prominent */}
                  {auction.currentPlayer.location && (
                    <div className="text-3xl font-bold text-cyan-400 mb-6 drop-shadow">📍 {auction.currentPlayer.location}</div>
                  )}
                  
                  {/* Player Details Grid */}
                  <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-gray-700/50 rounded-lg p-4">
                      <div className="text-gray-400 text-sm font-semibold uppercase mb-2">Role</div>
                      <div className="text-2xl font-black text-blue-400">{auction.currentPlayer.role}</div>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-4">
                      <div className="text-gray-400 text-sm font-semibold uppercase mb-2">Location</div>
                      <div className="text-2xl font-black text-purple-400">{auction.currentPlayer.location || '-'}</div>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-4">
                      <div className="text-gray-400 text-sm font-semibold uppercase mb-2">Base</div>
                      <div className="text-xl font-bold text-green-400">{formatPrice(auction.currentPlayer.basePrice)}</div>
                    </div>
                  </div>

                  <div className={`bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-8 mb-8 relative shadow-2xl transition-all duration-500 ${soldFlash ? 'sold-team-glow ring-4 ring-green-400' : ''}`}>
                    <p className="text-white text-sm font-bold uppercase tracking-widest mb-3 drop-shadow">Current Bid</p>
                    <p className="bid-amount text-7xl font-black text-white drop-shadow-lg">
                      {formatPrice(auction.currentPlayerEntry?.currentBid || auction.currentPlayer.basePrice)}
                    </p>
                    {auction.currentPlayerEntry?.currentBidder && (
                      <div className="mt-6 flex items-center justify-center gap-4">
                        {auction.currentPlayerEntry.currentBidder.logo && (
                          <img 
                            src={auction.currentPlayerEntry.currentBidder.logo} 
                            alt="" 
                            className="w-16 h-16 rounded-full border-4 border-white shadow-xl object-cover"
                          />
                        )}
                        <div>
                          <p className="text-white font-bold text-2xl drop-shadow">{auction.currentPlayerEntry.currentBidder.name}</p>
                          <p className="text-white/90 text-sm uppercase font-semibold drop-shadow">Current Bidder</p>
                        </div>
                      </div>
                    )}
                    {animLogo && animLogo.team?.logo && (
                      <img src={animLogo.team.logo} alt="" className="w-16 h-16 rounded-full absolute -top-8 right-8 auction-logo-fly border-4 border-white" />
                    )}
                  </div>

                  <p className="text-gray-400">
                    Base Price: {formatPrice(auction.currentPlayer.basePrice)}
                  </p>
                </>
              ) : (
                <div className="py-16">
                  <Gavel className="w-20 h-20 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400 text-xl">Waiting for next player...</p>
                </div>
              )}
            </div>

            {/* Auto Bid Buttons */}
            {auction.currentPlayer && auction.status === 'live' && (
              <div className="mt-8">
                <TeamBiddingButtons
                  teams={auction.teamPurses?.map(tp => ({
                    _id: tp.team._id,
                    name: tp.team.name,
                    shortName: tp.team.shortName,
                    logo: tp.team.logo
                  })) || []}
                  onAutoBid={handleAutoBid}
                  isLoading={false}
                  currentBidderId={auction.currentPlayerEntry?.currentBidder?._id}
                />
              </div>
            )}
          </div>

          {/* Team Purses */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Team Purses
            </h3>
            <div className="space-y-3">
              {auction.teamPurses?.map((tp) => (
                <div key={tp.team._id} className="card bg-gray-800 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      {tp.team.logo && (
                        <img src={tp.team.logo} alt="" className="w-8 h-8 mr-2 rounded" />
                      )}
                      <span className="font-medium">{tp.team.shortName}</span>
                    </div>
                    <span className="text-sm text-gray-400">{tp.playersCount} players</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Remaining:</span>
                    <span className="player-price text-green-400">{formatPrice(tp.remaining)}</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                    <div 
                      className="bg-primary-600 h-2 rounded-full"
                      style={{ width: `${(tp.remaining / (tp.remaining + tp.spent)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="card bg-gray-800 p-4 mt-6">
              <h4 className="font-medium mb-3">Auction Stats</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Players</span>
                  <span>{auction.stats?.totalPlayers || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Sold</span>
                  <span className="text-green-400">{auction.stats?.soldPlayers || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Unsold</span>
                  <span className="text-red-400">{auction.stats?.unsoldPlayers || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Spent</span>
                  <span>{formatPrice(auction.stats?.totalSpent)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuctionLivePage;
