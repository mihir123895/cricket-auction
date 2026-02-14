# 🧪 Auto-Bid Feature Testing Guide

## Quick Start Testing

### 1. Backend Verification

**Check if auto-bid increment logic works:**

```bash
# Start Node REPL in server directory
cd server
node

# Then in REPL:
const Auction = require('./src/models/Auction');

// Create test auction (mock)
const schema = Auction.schema;
const testAuction = new schema.obj();

// Test calculations
console.log(testAuction.methods.getAutomaticBidAmount.call({}, 100000));    // 200000 ✓
console.log(testAuction.methods.getAutomaticBidAmount.call({}, 1000000));   // 1200000 ✓
console.log(testAuction.methods.getAutomaticBidAmount.call({}, 3000000));   // 3500000 ✓
```

### 2. Frontend Components Verification

**Verify TeamBiddingButtons component renders:**

1. Open browser DevTools
2. Go to auction control or live page
3. Check if team buttons grid appears below player card
4. Each button should show:
   - ✓ Team logo
   - ✓ Team short name (MI, CSK, RCB, etc.)
   - ✓ Hover effect
   - ✓ Click handling

### 3. Manual Testing in System

#### Step A: Setup
```
1. Open: Admin Panel → Tournaments → Select Tournament
2. Click: "Auction Control"
3. Initialize Auction (if not done)
4. Click: "Start" button
5. Click: "Next Player" to load first player
```

#### Step B: Test Auto-Bid in Admin Control
```
1. Scroll to "🏏 Auto Bid" section
2. Current price shows as Base Price of player
3. Click "MI" button
   ✓ Bid amount changes to Base Price + Increment
   ✓ "MI" becomes highlighted
   ✓ Toast: "Automatic bid placed! 🏏"
4. Click "CSK" button
   ✓ Bid increases by correct increment
   ✓ "CSK" becomes highlighted
5. Repeat for different price ranges:
   - ₹1L-₹10L range (click multiple times, verify +₹1L)
   - ₹11L-₹30L range (verify +₹2L)
   - ₹30L+ range (verify +₹5L)
```

#### Step C: Test Manual Bid Still Works
```
1. In "Manual Bid" section:
   - Select Team: Choose a team
   - Enter amount
   - Click "Place Bid" button
   ✓ Should work as before
   ✓ Bid history updates
```

#### Step D: Test Auto-Bid in Live Page
```
1. Open live page in new tab: /auction/:tournamentId
2. Test auto-bid buttons (same as Step B)
3. Verify real-time updates reflect in this tab too
```

#### Step E: Test Sell Flow with Auto-Bid
```
1. Auto-bid multiple times
2. Click "SOLD" button
   ✓ Sold animation plays
   ✓ Team highlighted correctly
3. Click "Next Player"
4. Auto-bid on new player works
```

---

## Expected Behavior Chart

| Action | Expected Result | Status |
|--------|-----------------|--------|
| Click team button at ₹1L | Bid → ₹2L (+1L) | ✓ |
| Click team button at ₹5L | Bid → ₹6L (+1L) | ✓ |
| Click team button at ₹10L | Bid → ₹12L (+2L) | ✓ |
| Click team button at ₹25L | Bid → ₹27L (+2L) | ✓ |
| Click team button at ₹30L | Bid → ₹35L (+5L) | ✓ |
| Click team button at ₹40L | Bid → ₹45L (+5L) | ✓ |
| Team logo shows when winning | Current bidder highlighted | ✓ |
| Budget exhausted team | Error toast | ✓ |
| Auction not live | Error toast | ✓ |

---

## Browser Console Checks

Open DevTools (F12) and check:

```javascript
// 1. Check if API method exists
window.apiObject?.placeAutomaticBid // Should be a function

// 2. Check network tab
// POST request to: /api/auctions/tournament/{id}/auto-bid
// Body: { teamId: "..." }
// Status: 200 (success)

// 3. Check WebSocket events
// Event: auction:bid
// Data should include: { team, amount, isAutomaticBid: true }
```

---

## Test Scenarios

### Scenario 1: Basic Auto-Bid Flow
```
✓ Player loaded
✓ Click MI button → bid updates
✓ Click CSK button → bid updates
✓ Increment correct
✓ UI updates
```

### Scenario 2: Increment Range Change
```
✓ Bid at ₹10L (still +1L range)
✓ Click button → ₹11L (enters +2L range)
✓ Verify next click → ₹13L not ₹12L
```

### Scenario 3: Multiple Users
```
1. Open two browser tabs/windows with same auction
2. In Tab 1: Click auto-bid
3. Verify Tab 2 updates in real-time
✓ Both show same current bid
✓ Both see current bidder
```

### Scenario 4: Error Handling
```
1. Create scenario where team has 0 budget remaining
2. Try to auto-bid
✓ Error toast appears
✓ No bid placed
✓ UI reverts

2. Try to auto-bid when auction is paused
✓ Error: "Auction is not live"
```

### Scenario 5: Mixed Bidding
```
✓ Manual bid on player
✓ Switch to auto-bid
✓ Back to manual
✓ All work together
```

---

## Performance Checklist

- [ ] TeamBiddingButtons component loads quickly
- [ ] No console errors when clicking buttons
- [ ] API response time < 1 second
- [ ] WebSocket updates arrive in real-time
- [ ] Responsive on mobile (buttons stack properly)
- [ ] No memory leaks on rapid bidding

---

## Accessibility Checklist

- [ ] Team buttons have descriptive titles (hover text)
- [ ] Keyboard navigation works
- [ ] Color contrast sufficient
- [ ] Loading spinner indicates state change
- [ ] Toast messages describe what happened

---

## Integration Checklist

- [ ] ✅ No existing feature broken
- [ ] ✅ Manual bidding still works
- [ ] ✅ Sell/Unsold functionality works
- [ ] ✅ Auction timer unaffected
- [ ] ✅ Player switching works
- [ ] ✅ Stats update correctly
- [ ] ✅ Team purses reflect bids
- [ ] ✅ Bid history includes auto-bids

---

## Success Criteria

✅ All auto-bid buttons appear with team logos
✅ Clicking button places bid with correct increment
✅ Increment logic works for all three ranges
✅ Error handling works (displays toast)
✅ Manual bidding still works
✅ Real-time updates via WebSocket
✅ Sold animation shows correct team
✅ No console errors
✅ Mobile responsive
✅ Works with existing features

---

## Rollback Plan (if issues)

If critical issues found:

```bash
# Revert these files:
git checkout -- server/src/models/Auction.js
git checkout -- server/src/controllers/auctionController.js
git checkout -- server/src/routes/auctions.js
git checkout -- client/src/services/api.js
git checkout -- client/src/pages/admin/AuctionControl.jsx
git checkout -- client/src/pages/auction/AuctionLivePage.jsx

# Remove new component:
rm client/src/components/TeamBiddingButtons.jsx

# Restart servers
npm run dev (in respective directories)
```

---

## Test Data Setup

For testing, ensure you have:
- ✅ Tournament with multiple teams
- ✅ Players with various base prices
- ✅ Teams with sufficient budgets
- ✅ At least one admin/auctioneer account

---

## Debugging Tips

### Button not appearing?
1. Check if `auction.currentPlayer` exists
2. Check if `auction.status === 'live'`
3. Check if `auction.teamPurses` populated
4. Check browser console for errors

### Auto-bid not working?
1. Check Network tab for API request
2. Look for error in response body
3. Verify team budget > next bid amount
4. Check WebSocket connection status

### Increment wrong?
1. Log `getAutomaticBidAmount()` return value
2. Check current price matches what UI shows
3. Verify price range conditions in logic

### UI not updating?
1. Check WebSocket `auction:bid` event
2. Verify `setAuction()` hook firing
3. Check if component unmounting/remounting

---

## Sign-Off Checklist

- [ ] Backend logic tested and working
- [ ] Frontend components rendering correctly
- [ ] API endpoints responding correctly
- [ ] WebSocket real-time updates working
- [ ] Error handling working for all scenarios
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Manual bidding still works
- [ ] All existing features unaffected
- [ ] Documentation complete
- [ ] Ready for production deployment

