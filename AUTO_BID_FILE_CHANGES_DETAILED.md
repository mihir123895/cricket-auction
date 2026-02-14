# 📋 Auto-Bid Feature - Detailed File Changes

## Backend Changes

### 1. `server/src/models/Auction.js`

**Added Method**: `getAutomaticBidAmount(currentAmount)`

```javascript
// Location: After getNextBidAmount method (line ~170)

// Get automatic bid amount with cricket-specific increment logic
// 1-10 lakh: +1 lakh | 11-30 lakh: +2 lakh | 30+ lakh: +5 lakh
auctionSchema.methods.getAutomaticBidAmount = function(currentAmount) {
  // Convert to lakhs for easier calculation
  const amountInLakhs = currentAmount / 100000;
  
  let nextAmount;
  
  if (amountInLakhs <= 10) {
    // 1-10 lakh range: increment by 1 lakh
    nextAmount = currentAmount + 100000;
  } else if (amountInLakhs <= 30) {
    // 11-30 lakh range: increment by 2 lakh
    nextAmount = currentAmount + 200000;
  } else {
    // 30+ lakh range: increment by 5 lakh
    nextAmount = currentAmount + 500000;
  }
  
  return nextAmount;
};
```

**Why**: Core logic for calculating automatic bid amounts based on price ranges

---

### 2. `server/src/controllers/auctionController.js`

**Added Endpoint Handler**: `placeAutomaticBid(req, res)`

```javascript
// Location: After placeBid method (line ~524)

// @desc    Place automatic bid (team button click with auto-increment)
// @route   POST /api/auctions/tournament/:tournamentId/auto-bid
// @access  Private/Admin or Auctioneer or Team Owner
exports.placeAutomaticBid = asyncHandler(async (req, res) => {
  const { teamId } = req.body;
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is not live'
    });
  }

  if (!auction.currentPlayerEntry) {
    return res.status(400).json({
      success: false,
      error: 'No active player for bidding'
    });
  }

  // Get current bid amount (base price if no bids yet)
  const currentBid = auction.currentPlayerEntry.currentBid || 
                     auction.currentPlayerEntry.basePrice;

  // Calculate next automatic bid amount using cricket increment logic
  const nextBidAmount = auction.getAutomaticBidAmount(currentBid);

  // Validate team can bid
  const { canBid, reason } = auction.canTeamBid(teamId, nextBidAmount);
  if (!canBid) {
    return res.status(400).json({
      success: false,
      error: reason
    });
  }

  // Get team details
  const team = await Team.findById(teamId).select('name shortName logo');

  // Add bid
  const bid = auction.addBid(teamId, nextBidAmount, req.user.id);
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:bid', {
    team: team,
    amount: nextBidAmount,
    timestamp: bid.timestamp,
    timer: auction.timer,
    isAutomaticBid: true
  });

  res.json({
    success: true,
    data: {
      bid,
      currentBid: nextBidAmount,
      currentBidder: team,
      timer: auction.timer,
      isAutomaticBid: true
    }
  });
});
```

**Why**: Handles API requests for automatic bidding, calculates amount, validates, and broadcasts

---

### 3. `server/src/routes/auctions.js`

**Added Route**:

```javascript
// Location: After /bid route (line ~52)

router.post(
  '/tournament/:tournamentId/auto-bid',
  authorize('admin', 'auctioneer', 'team_owner'),
  validateTournamentId,
  auctionController.placeAutomaticBid
);
```

**Why**: Maps HTTP POST request to the auto-bid handler

---

## Frontend Changes

### 1. `client/src/services/api.js`

**Added API Method**:

```javascript
// Location: In auctionAPI object (after placeBid)

placeAutomaticBid: (tournamentId, teamId) =>
  api.post(`/auctions/tournament/${tournamentId}/auto-bid`, { teamId }),
```

**Why**: Frontend wrapper for calling the backend auto-bid endpoint

---

### 2. `client/src/components/TeamBiddingButtons.jsx` ✨ NEW FILE

```jsx
import { useState } from 'react';
import toast from 'react-hot-toast';

const TeamBiddingButtons = ({ teams, onAutoBid, isLoading = false, currentBidderId = null }) => {
  const [selectedTeam, setSelectedTeam] = useState(null);

  const handleTeamClick = async (teamId, teamName) => {
    if (isLoading) {
      toast.error('Bid in progress...');
      return;
    }

    try {
      setSelectedTeam(teamId);
      await onAutoBid(teamId);
      setSelectedTeam(null);
    } catch (error) {
      setSelectedTeam(null);
      console.error('Auto bid error:', error);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider">🏏 Auto Bid</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
        {teams.map((team) => {
          const isCurrentBidder = currentBidderId && currentBidderId.toString() === team._id.toString();
          const isSelected = selectedTeam === team._id;
          
          return (
            <button
              key={team._id}
              onClick={() => handleTeamClick(team._id, team.name)}
              disabled={isLoading}
              className={`
                relative p-3 rounded-lg font-semibold text-sm transition-all duration-200
                flex flex-col items-center gap-2 overflow-hidden
                ${
                  isCurrentBidder
                    ? 'ring-2 ring-yellow-400 bg-yellow-500/20'
                    : 'bg-gray-700 hover:bg-gray-600'
                }
                ${isSelected ? 'opacity-50 scale-95' : 'hover:scale-105'}
                ${isLoading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
                disabled:opacity-50
              `}
              title={`${team.name} - Click to auto bid`}
            >
              {/* Team Logo */}
              {team.logo && (
                <img
                  src={team.logo}
                  alt={team.shortName}
                  className="h-8 w-8 object-contain rounded"
                />
              )}
              
              {/* Team Short Name */}
              <span className="text-white font-bold text-xs">
                {team.shortName}
              </span>

              {/* Loading indicator */}
              {isSelected && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                </div>
              )}

              {/* Current bidder indicator */}
              {isCurrentBidder && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Info */}
      <p className="text-xs text-gray-400 mt-3">
        Click any team button to place automatic bid with smart increments
      </p>
    </div>
  );
};

export default TeamBiddingButtons;
```

**Why**: Reusable React component displaying team buttons for auto-bidding

---

### 3. `client/src/pages/admin/AuctionControl.jsx`

**Import Added** (line 8):
```javascript
import TeamBiddingButtons from '../../components/TeamBiddingButtons';
```

**Handler Added** (after handleBid):
```javascript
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
```

**UI Updated** (Bidding section):
```jsx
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
      {/* ...existing manual bid form... */}
    </div>
  </div>
)}
```

**Why**: Integrates auto-bid feature into admin control page above manual bidding form

---

### 4. `client/src/pages/auction/AuctionLivePage.jsx`

**Imports Added** (lines 4-5):
```javascript
import toast from 'react-hot-toast';
import TeamBiddingButtons from '../../components/TeamBiddingButtons';
```

**Handler Added** (after visual effects):
```javascript
const handleAutoBid = async (teamId) => {
  try {
    await auctionAPI.placeAutomaticBid(tournamentId, teamId);
    toast.success('Automatic bid placed! 🏏');
  } catch (error) {
    toast.error(error.response?.data?.error || 'Failed to place automatic bid');
  }
};
```

**UI Added** (after current player card):
```jsx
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
```

**Why**: Integrates auto-bid feature into live auction page for viewer participation

---

## Summary of Changes

| Category | File | Type | Lines Added |
|----------|------|------|-------------|
| Backend | Auction.js | Method | ~25 |
| Backend | auctionController.js | Handler | ~65 |
| Backend | auctions.js | Route | ~7 |
| Frontend | api.js | Method | 1 |
| Frontend | TeamBiddingButtons.jsx | Component | 80 |
| Frontend | AuctionControl.jsx | Import + Handler + UI | ~15 |
| Frontend | AuctionLivePage.jsx | Import + Handler + UI | ~20 |
| **Total** | **7 files** | **Mixed** | **~185** |

---

## No Changes Made To

- ✅ User authentication
- ✅ Database schema
- ✅ Existing auction flow
- ✅ Manual bidding logic
- ✅ Player management
- ✅ Team management
- ✅ WebSocket core
- ✅ Any other features

---

## Breaking Changes

**None!** ✅

All existing functionality preserved. Auto-bid is purely additive.

---

## Backward Compatibility

**100% Compatible** ✅
- Old code paths still work
- Manual bidding unchanged
- Existing endpoints unchanged
- No database migrations needed
- Can be rolled back anytime

