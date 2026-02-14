import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auctionAPI, tournamentAPI, teamAPI } from '../../services/api';
import { ChevronLeft, Play, Pause, SkipForward, Check, X, RotateCcw, Gavel, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import TeamBidderIndicator from '../../components/TeamBidderIndicator';
import AuctionStrip from '../../components/AuctionStrip';
import TeamBiddingButtons from '../../components/TeamBiddingButtons';
import { useAuctionLive } from '../../hooks/useAuctionLive';
import { useSocket } from '../../context/SocketContext';

const AuctionControl = () => {
  const { tournamentId } = useParams();
  const { auction, loading: auctionLoading, lastEvent } = useAuctionLive(tournamentId);
  const { socket } = useSocket();
  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [bidAmount, setBidAmount] = useState(0);
  const [animLogo, setAnimLogo] = useState(null);
  const [soldFlash, setSoldFlash] = useState(false);
  const [unsoldFlash, setUnsoldFlash] = useState(false);
  const [soldAnimation, setSoldAnimation] = useState(null);
  const [bidHistory, setBidHistory] = useState([]);
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    const fetchTeamsAndTournament = async () => {
      try {
        const [tournamentRes, teamsRes] = await Promise.all([
          tournamentAPI.getById(tournamentId),
          teamAPI.getByTournament(tournamentId)
        ]);
        setTournament(tournamentRes.data.data);
        setTeams(teamsRes.data.data);
      } catch (error) { toast.error('Failed to load data'); }
      finally { setLoading(false); }
    };
    fetchTeamsAndTournament();
  }, [tournamentId]);

  useEffect(() => {
    if (auction?.currentPlayerEntry?.currentBidder) {
      setBidHistory(prev => [{ team: auction.currentPlayerEntry.currentBidder, amount: auction.currentPlayerEntry.currentBid, timestamp: new Date() }, ...prev.slice(0, 4)]);
      setAnimLogo({ team: auction.currentPlayerEntry.currentBidder, amount: auction.currentPlayerEntry.currentBid });
      setTimeout(() => setAnimLogo(null), 900);
    }
  }, [auction?.currentPlayerEntry?.currentBid]);

  // Listen to socket bid events for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleBidEvent = (data) => {
      console.log('[Socket Bid Event]', data);
      // Update UI immediately with new bid info
      if (data.team && data.amount) {
        toast.success(`${data.team.shortName} bid ₹${(data.amount / 100000).toFixed(2)}L`);
      }
    };

    socket.on('auction:bid', handleBidEvent);

    return () => {
      socket.off('auction:bid', handleBidEvent);
    };
  }, [socket]);

  const handleInitialize = async () => {
    try { await auctionAPI.initialize(tournamentId); toast.success('Auction initialized'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to initialize'); }
  };

  const handleStart = async () => {
    try { await auctionAPI.start(tournamentId); toast.success('Auction started'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to start'); }
  };

  const handlePause = async () => {
    try { await auctionAPI.pause(tournamentId); toast.success('Auction paused'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to pause'); }
  };

  const handleNextPlayer = async () => {
    try { 
      setSoldAnimation(null);
      await auctionAPI.nextPlayer(tournamentId); 
      setBidAmount(0);
    }
    catch (error) { toast.error(error.response?.data?.error || 'Failed'); }
  };

  const handleBid = async () => {
    if (!selectedTeam || !bidAmount) { toast.error('Select team and enter amount'); return; }
    try { await auctionAPI.placeBid(tournamentId, selectedTeam, bidAmount); toast.success('Bid placed'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to place bid'); }
  };

  const handleAutoBid = async (teamId) => {
    try {
      await auctionAPI.placeAutomaticBid(tournamentId, teamId);
      toast.success('Automatic bid placed! 🏏');
      setBidAmount(0);
      setSelectedTeam('');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to place automatic bid');
    }
  };

  const handleSell = async () => {
    try { 
      if (auction?.currentPlayerEntry?.currentBidder && auction?.currentPlayer) {
        setSoldAnimation({
          playerName: auction.currentPlayer.name,
          teamName: auction.currentPlayerEntry.currentBidder.name,
          teamLogo: auction.currentPlayerEntry.currentBidder.logo,
          amount: auction.currentPlayerEntry.currentBid
        });
      }
      await auctionAPI.sell(tournamentId); 
      toast.success('Player sold!'); 
    }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to sell'); }
  };

  const handleUnsold = async () => {
    try { await auctionAPI.markUnsold(tournamentId); toast.success('Marked unsold'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed'); }
  };

  const handleUndo = async () => {
    try { await auctionAPI.undo(tournamentId); toast.success('Action undone'); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to undo'); }
  };

  const formatPrice = (amt) => { if (!amt) return '₹0'; if (amt >= 10000000) return `₹${(amt / 10000000).toFixed(2)} Cr`; if (amt >= 100000) return `₹${(amt / 100000).toFixed(2)} L`; return `₹${amt.toLocaleString()}`; };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" /></div>;

  return (
    <div className="relative">
      {/* Live Bidding Team Badge - Top Left */}
      {auction?.status === 'live' && auction?.currentPlayerEntry?.currentBidder && (
        <TeamBidderIndicator 
          team={auction.currentPlayerEntry.currentBidder}
          position="fixed-top-left"
          label="Now Bidding"
          showPrice={formatPrice(auction.currentPlayerEntry?.currentBid)}
        />
      )}

      {/* Live Broadcast Preview - synced with OBS */}
      {auction?.currentPlayer && showPreview && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, width: '100%', pointerEvents: 'none', zIndex: 50 }}>
          <AuctionStrip
            bid={auction.currentPlayerEntry?.currentBid || auction.currentPlayer.basePrice}
            player={auction.currentPlayer}
            team={auction.currentPlayerEntry?.currentBidder}
            tournament={tournament}
            status={lastEvent}
          />
        </div>
      )}

      {/* Bidding History - Top Right */}
      {auction?.status === 'live' && bidHistory.length > 0 && (
        <div className="fixed top-4 right-4 z-50 w-72">
          <div className="bg-gray-100 border-2 border-purple-400 rounded-lg p-4 shadow-lg">
            <h4 className="text-sm font-bold text-purple-600 mb-3 uppercase">Recent Bids</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {bidHistory.map((bid, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm bg-gray-200 p-2 rounded">
                  <div className="flex items-center gap-2">
                    {bid.team.logo && (
                      <img src={bid.team.logo} alt="" className="w-6 h-6 rounded" />
                    )}
                    <span className="font-medium text-gray-800">{bid.team.shortName}</span>
                  </div>
                  <span className="text-green-600 font-bold">{formatPrice(bid.amount)}</span>
                </div>
              ))}
            </div>
          </div>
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

      <Link to="/admin" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6"><ChevronLeft className="w-5 h-5 mr-1" />Back</Link>
      <div className="flex justify-between items-center mb-6">
        <div><h1 className="text-2xl font-bold">Auction Control</h1><p className="text-gray-600">{tournament?.name}</p></div>
        {auction?.status === 'live' && <span className="live-indicator bg-red-600 text-white px-3 py-1 rounded-full">LIVE</span>}
      </div>

      {!auction ? (
        <div className="card p-8 text-center">
          <Gavel className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Auction Not Initialized</h2>
          <p className="text-gray-600 mb-6">Initialize the auction to start bidding</p>
          <button onClick={handleInitialize} className="btn btn-primary">Initialize Auction</button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Controls */}
            <div className="card p-4 flex flex-wrap gap-2">
              {auction.status !== 'live' && <button onClick={handleStart} className="btn btn-success"><Play className="w-4 h-4 mr-2" />Start</button>}
              {auction.status === 'live' && <button onClick={handlePause} className="btn btn-warning"><Pause className="w-4 h-4 mr-2" />Pause</button>}
              <button onClick={handleNextPlayer} className="btn btn-primary" disabled={auction.status !== 'live'}><SkipForward className="w-4 h-4 mr-2" />Next Player</button>
              <button onClick={handleUndo} className="btn btn-secondary"><RotateCcw className="w-4 h-4 mr-2" />Undo</button>
              <button onClick={() => setShowPreview(v => !v)} className={`btn ${showPreview ? 'btn-primary' : 'btn-secondary'}`} title="Toggle broadcast preview">{showPreview ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}Preview</button>
              <a href={`/overlay/auction-admin/${tournamentId}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">📺 OBS Strip</a>
            </div>

            {/* Live Preview Info */}
            {showPreview && auction?.currentPlayer && (
              <div className="card p-3 bg-blue-50 border-2 border-blue-300 text-center">
                <p className="text-sm text-blue-700 font-medium">🔴 Live Preview Active — Synced with OBS overlay in real-time</p>
              </div>
            )}

            {/* Current Player */}
            <div className={`card p-6 transition-all duration-200 ${soldFlash ? 'anim-player-sold' : ''} ${unsoldFlash ? 'anim-player-unsold' : ''} relative overflow-hidden`}>
              <h3 className="font-semibold mb-4">Current Player</h3>
              {auction.currentPlayer ? (
                <div className="text-center relative">
                  {/* Large Player Photo with Glow */}
                  <div className="relative inline-block mx-auto mb-6">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 blur-xl opacity-30"></div>
                    {auction.currentPlayer.photo && (
                      <img src={auction.currentPlayer.photo} alt="" className="relative w-48 h-48 rounded-full object-cover border-6 border-gray-800 shadow-2xl" />
                    )}
                  </div>
                  
                  {/* Player Name - Larger */}
                  <h4 className="text-5xl font-black mb-4 drop-shadow-lg">{auction.currentPlayer.name}</h4>
                  
                  {/* Player Location - Prominent */}
                  {auction.currentPlayer.location && (
                    <div className="text-2xl font-bold text-blue-600 mb-4">📍 {auction.currentPlayer.location}</div>
                  )}
                  
                  {/* Player Details Badge */}
                  <div className="bg-gradient-to-r from-gray-100 to-gray-50 rounded-xl p-4 mb-4 inline-block border-2 border-gray-300 shadow-md">
                    <div className="flex justify-center gap-4 flex-wrap">
                      <div className="flex flex-col items-center">
                        <span className="text-xs text-gray-600 font-semibold">Role</span>
                        <span className="badge badge-primary text-base mt-1">{auction.currentPlayer.role}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-xs text-gray-600 font-semibold">Location</span>
                        <span className="badge badge-gray text-base mt-1">{auction.currentPlayer.location || '-'}</span>
                      </div>
                      {auction.currentPlayer.basePrice && (
                        <div className="flex flex-col items-center">
                          <span className="text-xs text-gray-600 font-semibold">Base Price</span>
                          <span className="font-bold text-lg text-green-600 mt-1">{formatPrice(auction.currentPlayer.basePrice)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Base Price */}
                  <p className="text-sm text-gray-600 mb-3">Base Price: <span className="font-bold text-lg">{formatPrice(auction.currentPlayer.basePrice)}</span></p>
                  
                  {/* Current Bid */}
                  <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl p-4 mb-4 shadow-lg">
                    <p className="text-white text-sm mb-1 font-semibold">Current Bid</p>
                    <p className="text-5xl font-black text-white" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
                      {formatPrice(auction.currentPlayerEntry?.currentBid || auction.currentPlayer.basePrice)}
                    </p>
                  </div>
                  
                  {/* Current Bidder */}
                  {auction.currentPlayerEntry?.currentBidder && (
                    <div className={`flex items-center justify-center gap-3 mb-4 ${soldFlash ? 'sold-team-glow' : ''}`}>
                      {auction.currentPlayerEntry.currentBidder.logo && (
                        <img 
                          src={auction.currentPlayerEntry.currentBidder.logo} 
                          alt="" 
                          className="w-10 h-10 rounded-full border-3 border-blue-500 bidding-team-circle shadow-md"
                        />
                      )}
                      <p className="text-gray-700 font-bold text-lg">{auction.currentPlayerEntry.currentBidder.name}</p>
                    </div>
                  )}
                  
                  {/* My Bid Team Indicator - Bottom Right */}
                  {selectedTeam && teams.find(t => t._id === selectedTeam) && (
                    <div className="absolute bottom-4 right-4 my-bid-indicator">
                      <div className="bg-blue-600 text-white rounded-full p-3 border-2 border-blue-400 shadow-lg flex flex-col items-center gap-1 w-24 h-24 flex items-center justify-center">
                        <div className="text-xs font-bold uppercase text-center">My Bid</div>
                        {teams.find(t => t._id === selectedTeam)?.logo && (
                          <img 
                            src={teams.find(t => t._id === selectedTeam).logo} 
                            alt="" 
                            className="w-12 h-12 rounded-full border-2 border-white"
                          />
                        )}
                        <div className="text-xs font-bold text-center">{teams.find(t => t._id === selectedTeam)?.shortName}</div>
                      </div>
                    </div>
                  )}
                  
                  {animLogo && animLogo.team?.logo && (
                    <img src={animLogo.team.logo} alt="" className="w-12 h-12 rounded-full absolute right-6 top-6 auction-logo-fly" />
                  )}
                  
                  {soldFlash && auction.currentPlayerEntry?.currentBidder && (
                    <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none rounded">
                      <div className="sold-overlay-large">
                        <div className="flex flex-col items-center gap-8">
                          <div className="hammer-strike">
                            <div className="text-8xl drop-shadow-2xl">🔨</div>
                          </div>
                          <div className="sold-badge text-6xl font-black drop-shadow-2xl" style={{ textShadow: '0 8px 16px rgba(0,0,0,0.8), 0 0 30px rgba(255,215,0,0.6)' }}>
                            SOLD TO
                          </div>
                          <div className="flex items-center gap-6 bg-green-600/90 px-8 py-6 rounded-2xl shadow-2xl backdrop-blur">
                            {auction.currentPlayerEntry.currentBidder.logo && (
                              <img 
                                src={auction.currentPlayerEntry.currentBidder.logo} 
                                alt="" 
                                className="w-20 h-20 rounded-full border-4 border-white shadow-lg"
                              />
                            )}
                            <div>
                              <div className="text-white text-4xl font-black drop-shadow-lg">{auction.currentPlayerEntry.currentBidder.name}</div>
                              <div className="text-white/90 text-2xl font-bold drop-shadow">{formatPrice(auction.currentPlayerEntry?.currentBid)}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {unsoldFlash && (
                    <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none rounded">
                      <div className="unsold-overlay-large">
                        <div className="bg-red-600 text-white px-8 py-4 rounded-full font-black text-4xl shadow-2xl" style={{ textShadow: '0 4px 12px rgba(0,0,0,0.8)' }}>
                          ✗ UNSOLD ✗
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : <p className="text-center text-gray-500 py-8">No player selected</p>}
            </div>

            {/* Bidding */}
            {auction.currentPlayer && (
              <div className="space-y-4">
                {/* Team Auto Bid Buttons */}
                <TeamBiddingButtons
                  teams={teams}
                  onAutoBid={handleAutoBid}
                  isLoading={false}
                  currentBidderId={auction.currentPlayerEntry?.currentBidder?._id}
                />

                {/* Manual Bid Form */}
                <div className="card p-4">
                  <h3 className="font-semibold mb-3">Manual Bid</h3>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <select className="input" value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
                      <option value="">Select Team</option>
                      {teams.map(t => <option key={t._id} value={t._id}>{t.name} ({formatPrice(t.budget?.remaining)})</option>)}
                    </select>
                    <input type="number" className="input" placeholder="Amount" value={bidAmount} onChange={(e) => setBidAmount(parseInt(e.target.value))} />
                    <button onClick={handleBid} className="btn btn-primary">Place Bid</button>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button 
                      onClick={handleSell} 
                      className="btn btn-success flex-1" 
                      disabled={!auction.currentPlayerEntry?.currentBidder || (auction.currentPlayerEntry?.currentBid <= auction.currentPlayer?.basePrice)}
                      title={auction.currentPlayerEntry?.currentBid <= auction.currentPlayer?.basePrice ? 'Bid must be greater than base price' : ''}
                    >
                      <Check className="w-4 h-4 mr-2" />SOLD
                    </button>
                    <button onClick={handleUnsold} className="btn btn-danger flex-1"><X className="w-4 h-4 mr-2" />UNSOLD</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div>
            <div className="card p-4 mb-4">
              <h3 className="font-semibold mb-3">Stats</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>Total</span><span>{auction.stats?.totalPlayers}</span></div>
                <div className="flex justify-between"><span>Sold</span><span className="text-green-600">{auction.stats?.soldPlayers}</span></div>
                <div className="flex justify-between"><span>Unsold</span><span className="text-red-600">{auction.stats?.unsoldPlayers}</span></div>
                <div className="flex justify-between"><span>Spent</span><span>{formatPrice(auction.stats?.totalSpent)}</span></div>
              </div>
            </div>
            <div className="card p-4">
              <h3 className="font-semibold mb-3">Team Purses</h3>
              <div className="space-y-2">
                {auction.teamPurses?.map(tp => (
                  <div key={tp.team._id} className="flex justify-between text-sm">
                    <span>{tp.team.shortName}</span>
                    <span className="text-green-600">{formatPrice(tp.remaining)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuctionControl;
