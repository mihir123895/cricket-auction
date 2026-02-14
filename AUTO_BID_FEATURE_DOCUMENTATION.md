# 🏏 Team-Based Automatic Bidding Feature

## Overview

A new feature has been implemented that allows teams to place **automatic bids** on players using smart increment logic. Each cricket team gets a dedicated button, and clicking it automatically places the next bid with correct increments.

---

## ✨ Features

### 1. **Manual Bid** (Existing)
- User manually selects team and enters amount
- Works as before in the system

### 2. **Automatic Bid (NEW)** 🆕
- Each team has a dedicated button with logo and name
- Click any team button → Automatic bid at next increment
- No need to manually enter amounts anymore

---

## 🔥 Smart Increment Logic

The system automatically calculates the next bid amount based on **price ranges**:

| Price Range | Increment |
|-------------|-----------|
| ₹1L - ₹10L | +₹1L |
| ₹11L - ₹30L | +₹2L |
| ₹30L+ | +₹5L |

### Example Flow:

```
Base Price = ₹1L
MI clicked    → ₹2L
CSK clicked   → ₹3L
RCB clicked   → ₹4L
...continues with +₹1L increment...
When reached ₹10L:
KKR clicked   → ₹12L  (+₹2L - moves to next range)
After ₹30L:
GT clicked    → ₹35L  (+₹5L - high value range)
```

---

## 🎮 How to Use

### In Auction Admin Control Page (`/admin/auction/:tournamentId`)

1. **Team Auto Bid Section** (Top of bidding area)
   - Shows grid of team buttons with logos
   - Each button displays team short name and logo
   - Click any team button to place automatic bid

2. **Manual Bid Section** (Below)
   - Traditional manual bid input
   - Select team + Enter amount + Place bid

### In Auction Live Page (`/auction/:tournamentId`)

1. **Team Auto Bid Buttons** (Below player card)
   - Same functionality as admin page
   - Allows viewers to participate in bidding
   - Visual indicator for current leading team

---

## 📋 Implementation Details

### Backend Files Modified/Created

#### 1. **Auction Model** (`server/src/models/Auction.js`)
- **New Method**: `getAutomaticBidAmount(currentAmount)`
  - Calculates next bid using smart increment logic
  - Input: Current bid amount
  - Output: Next bid amount with correct increment

#### 2. **Auction Controller** (`server/src/controllers/auctionController.js`)
- **New Endpoint**: `placeAutomaticBid(req, res)`
  - Route: `POST /auctions/tournament/:tournamentId/auto-bid`
  - Body: `{ teamId }`
  - Validates team can bid
  - Calls automatic increment calculator
  - Broadcasts via WebSocket

#### 3. **Routes** (`server/src/routes/auctions.js`)
- **New Route**: `/tournament/:tournamentId/auto-bid`
- Protected by: `auth`, `admin/auctioneer/team_owner`

### Frontend Files Modified/Created

#### 1. **API Service** (`client/src/services/api.js`)
- **New Method**: `placeAutomaticBid(tournamentId, teamId)`
- API Call: `POST /auctions/tournament/:tournamentId/auto-bid`

#### 2. **Team Bidding Components** (`client/src/components/TeamBiddingButtons.jsx`) ✨ NEW
- Grid display of team buttons
- Each button shows:
  - Team logo
  - Team short name (MI, CSK, RCB, etc.)
  - Loading state during bid placement
  - Glow effect for current bidder
- Responsive design (mobile, tablet, desktop)

#### 3. **Auction Admin Page** (`client/src/pages/admin/AuctionControl.jsx`)
- **New Handler**: `handleAutoBid(teamId)`
- New Component: `<TeamBiddingButtons />`
- Integrated above manual bid section
- Success toast: "Automatic bid placed! 🏏"

#### 4. **Auction Live Page** (`client/src/pages/auction/AuctionLivePage.jsx`)
- **New Handler**: `handleAutoBid(teamId)`
- New Component: `<TeamBiddingButtons />`
- Integrated below player card
- Same functionality as admin page

---

## 🧪 Testing Checklist

### ✅ Backend Testing

1. **Test Increment Logic**
   ```javascript
   // Test in Node/Postman
   auction.getAutomaticBidAmount(100000)  // ₹1L → ₹2L (expect 200000)
   auction.getAutomaticBidAmount(500000)  // ₹5L → ₹6L (expect 600000)
   auction.getAutomaticBidAmount(1000000) // ₹10L → ₹12L (expect 1200000)
   auction.getAutomaticBidAmount(3000000) // ₹30L → ₹35L (expect 3500000)
   ```

2. **Test Auto-Bid Endpoint**
   - Start auction
   - Press current player
   - Send: `POST /api/auctions/tournament/{id}/auto-bid`
   - Body: `{ teamId: "team-id" }`
   - Expected: Bid placed with correct amount

3. **Test Budget Validation**
   - Try to auto-bid with team having insufficient budget
   - Should return error message

4. **Test Socket Event**
   - Place auto-bid
   - Check WebSocket event includes `isAutomaticBid: true`
   - UI should update in real-time

### ✅ Frontend Testing

1. **Test TeamBiddingButtons Component**
   - Verify all team buttons display correctly
   - Check responsive layout on mobile
   - Verify logo images load

2. **Test Auto-Bid in Admin Page**
   - Click team button → Automatic bid placed
   - Verify current bid updates
   - Verify leading team highlighted
   - Verify success toast message
   - Check bid history updates

3. **Test Auto-Bid in Live Page**
   - Click team button → Automatic bid placed
   - Verify real-time updates via WebSocket
   - Verify response to other users' auto-bids

4. **Test Increment Logic UI**
   - Bid flow:
     - Base: ₹1L
     - Click MI (→ ₹2L)
     - Click CSK (→ ₹3L)
     - ...
     - Click when at ₹10L (→ ₹12L) ✓ Increment changes
     - ...
     - Click when at ₹30L (→ ₹35L) ✓ Increment changes

5. **Test Error Handling**
   - Network error during bid
   - Insufficient budget
   - Auction not live
   - Invalid team

### ✅ Integration Testing

1. **Mixed Bidding**
   - Manual bid, then auto-bid, then manual bid
   - All should work smoothly

2. **Multiple Users**
   - Different users bidding on same player
   - Real-time updates for all

3. **Player Sold**
   - Bid on player → Player sold
   - Next player → Auto-bid buttons work

---

## 🚀 Deployment Notes

### No Breaking Changes ✅
- Manual bidding still works exactly as before
- All existing endpoints unchanged
- Backward compatible

### New Dependencies
- None (uses existing react-hot-toast)

### Database Changes
- None (no schema changes)

### Environment Variables
- None required

---

## 📊 API Documentation

### New Endpoint: Place Automatic Bid

```http
POST /api/auctions/tournament/:tournamentId/auto-bid
Authorization: Bearer {token}
Content-Type: application/json

{
  "teamId": "team-mongodb-id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bid": {
      "team": "team-id",
      "amount": 200000,
      "timestamp": "2024-02-12T10:30:00Z",
      "isWinningBid": false
    },
    "currentBid": 200000,
    "currentBidder": {
      "_id": "team-id",
      "name": "Mumbai Indians",
      "shortName": "MI",
      "logo": "url"
    },
    "timer": { ... },
    "isAutomaticBid": true
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Insufficient budget" // or other error messages
}
```

---

## 🔧 Code Examples

### Calculate Next Auto-Bid Amount

```javascript
// In Auction.js model
const nextBidAmount = auction.getAutomaticBidAmount(currentBid);

// Examples:
getAutomaticBidAmount(100000)   // ₹1L → 200000 (₹2L)
getAutomaticBidAmount(1000000)  // ₹10L → 1200000 (₹12L)
getAutomaticBidAmount(3000000)  // ₹30L → 3500000 (₹35L)
```

### Place Automatic Bid

```javascript
// In React component
const handleAutoBid = async (teamId) => {
  try {
    await auctionAPI.placeAutomaticBid(tournamentId, teamId);
    toast.success('Automatic bid placed! 🏏');
  } catch (error) {
    toast.error(error.response?.data?.error);
  }
};
```

### Render Team Buttons

```jsx
<TeamBiddingButtons
  teams={auction.teamPurses?.map(tp => tp.team) || []}
  onAutoBid={handleAutoBid}
  isLoading={false}
  currentBidderId={auction.currentPlayerEntry?.currentBidder?._id}
/>
```

---

## 📱 UI Components

### Team Bidding Buttons Component

**Location:** `client/src/components/TeamBiddingButtons.jsx`

**Props:**
- `teams`: Array of team objects with `_id`, `name`, `shortName`, `logo`
- `onAutoBid`: Callback function when team button clicked
- `isLoading`: Boolean to show loading state
- `currentBidderId`: ID of current leading team

**Features:**
- Responsive grid layout
- Team logo and short name display
- Glow effect for current bidder
- Loading spinner during bid
- Hover effects and animations
- Disabled state during loading

---

## 🐛 Known Edge Cases Handled

1. ✅ Budget exhausted - returns error
2. ✅ Team already has max players - handled in team validation
3. ✅ Auction not live - returns error
4. ✅ No current player - returns error
5. ✅ Same team bidding twice - allowed (outbidding others)

---

## 📈 Future Enhancements

1. **Batch Auto-Bidding** - Team bids automatically up to a price limit
2. **Increment Customization** - Allow tournament organizers to set custom increments
3. **Bid Analytics** - Dashboard showing auto-bid vs manual-bid statistics
4. **AI Recommendations** - Suggest optimal bid price based on player stats
5. **Bid Ceiling** - Set maximum bid amount per team/player

---

## 🆘 Troubleshooting

### Auto-bid button not appearing?
- Check if user is authenticated
- Check if auction is live (`auction.status === 'live'`)
- Check if current player exists

### Auto-bid not working?
- Check network tab for API errors
- Verify team has sufficient budget
- Check WebSocket connection for real-time updates

### Increment logic not correct?
- Verify the ranges in `getAutomaticBidAmount()` method
- Test with specific amounts to verify calculation

---

## 📞 Support

For issues or questions about the new feature, check:
1. This documentation file
2. Code comments in the implementation files
3. API error responses (they contain helpful messages)

