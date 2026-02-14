# Team Badges & Bid Validation - Quick Reference

## What's New

### 1. Team Badges (Circular, All Teams)
- **Component:** `TeamBadges.jsx`
- **Location:** AuctionLivePage (below header)
- **Features:**
  - All participating teams shown as circular badges (w-20 h-20)
  - Active bidder: Gold glow + crown emoji (👑)
  - Inactive teams: Gray ring, 60% opacity
  - Real-time updates on bids

### 2. Sold Animation
- **Display:** Team logo, "PLAYER SOLD TO [Team Name]", Player name, Price
- **Duration:** 2 seconds with smooth fade/scale
- **Trigger:** When admin clicks SOLD button (after validation)
- **Effect:** Professional broadcast-style announcement

### 3. Bid Validation
- **Rule:** Bid must be **GREATER THAN** basePrice (not equal)
- **Frontend:** SOLD button disabled when bid ≤ basePrice
- **Backend:** Server rejects invalid bids with error message
- **Tooltip:** Shows validation error on hover

---

## Files Modified

| File | Changes |
|------|---------|
| `TeamBadges.jsx` | NEW - Reusable team badges component |
| `AuctionLivePage.jsx` | +Team badges, +Sold animation overlay, +Animation state |
| `AuctionControl.jsx` | +Bid validation on SOLD button |
| `auctionController.js` | +Bid validation in sellPlayer() |
| `index.css` | +@keyframes soldTextFadeScale animation |

---

## Implementation Details

### Component Usage
```jsx
// In AuctionLivePage
<TeamBadges 
  teams={tournament.teams}
  activeTeamId={auction.currentPlayerEntry?.currentBidder?._id}
/>
```

### Sold Animation Trigger
```javascript
const handleSold = () => {
  if (auction?.currentPlayerEntry?.currentBidder && auction?.currentPlayer) {
    setSoldAnimation({
      playerName: auction.currentPlayer.name,
      teamName: auction.currentPlayerEntry.currentBidder.name,
      teamLogo: auction.currentPlayerEntry.currentBidder.logo,
      amount: auction.currentPlayerEntry.currentBid
    });
    setTimeout(() => setSoldAnimation(null), 2000);
  }
  fetchData();
};
```

### Bid Validation
```javascript
// Backend (auctionController.js)
if (auction.currentPlayerEntry.currentBid <= auction.currentPlayer.basePrice) {
  return res.status(400).json({
    error: `Bid must be > base price`
  });
}

// Frontend (AuctionControl.jsx)
<button 
  disabled={auction.currentPlayerEntry?.currentBid <= auction.currentPlayer?.basePrice}
/>
```

---

## Testing Quick Checks

✅ Team badges show all teams
✅ Active team has gold glow & crown
✅ SOLD button disabled when bid ≤ basePrice
✅ Sold animation plays for 2 seconds
✅ Animation shows team logo & name
✅ No console errors

---

## Keyboard Shortcuts
None (manual control via UI)

---

## Common Issues & Solutions

**Issue:** Team badges not showing
- Check: tournament.teams populated?
- Check: Teams exist in database?

**Issue:** Sold animation not appearing
- Check: currentBidder set before clicking SOLD?
- Check: Browser DevTools for errors?

**Issue:** SOLD button always disabled
- Check: Bid > basePrice?
- Example: Base=50,000, Bid must be 50,001+

**Issue:** Bid validation backend error
- Check: API endpoint returns error message
- Check: Network tab in DevTools

---

## Performance Notes
- CSS animations use GPU acceleration (transform, opacity)
- No layout thrashing or reflow issues
- Smooth 60fps animations
- Lightweight component (~150 lines)

---

## Accessibility
- Buttons have disabled states
- Hover tooltips on validation errors
- Proper semantic HTML
- ARIA labels on team badges possible future enhancement
