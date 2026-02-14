# Quick Code Reference - ScoreCard Overlay Implementation

## Files Changed (3 files)

### 1. client/src/pages/matches/LiveScorePage.jsx

**Line 6 - Import ScoreCardOverlay**
```jsx
import ScoreCardOverlay from '../overlay/ScoreCardOverlay';
```

**Line 16 - Add state**
```jsx
const [showScoreOverlay, setShowScoreOverlay] = useState(false);
```

**Line 134 - Add conditional render at top of return**
```jsx
{showScoreOverlay && <ScoreCardOverlay matchId={id} />}
```

**Lines 140-155 - Add button**
```jsx
<div className="text-center mb-8 flex items-center justify-center gap-4">
  <span className="live-indicator bg-red-600 px-4 py-2 rounded-full text-sm font-semibold">
    LIVE
  </span>
  <button
    onClick={() => setShowScoreOverlay(!showScoreOverlay)}
    className={`px-6 py-2 rounded-lg font-semibold transition-all ${
      showScoreOverlay
        ? 'bg-green-600 hover:bg-green-700 text-white'
        : 'bg-gray-700 hover:bg-gray-600 text-white'
    }`}
  >
    {showScoreOverlay ? '✓ Overlay ON' : 'Overlay OFF'}
  </button>
</div>
```

---

### 2. client/src/pages/overlay/ScoreCardOverlay.jsx

**Line 5-6 - Update component signature**

OLD:
```jsx
export default function ScoreCardOverlay() {
  const { matchId } = useParams();
```

NEW:
```jsx
export default function ScoreCardOverlay({ matchId }) {
```

**Remove line that had:** `import { useParams } from 'react-router-dom';`

---

### 3. server/src/controllers/scoringController.js

**Lines 258-280 - In recordBall function, add cricket events (after line 268)**

```javascript
// Emit socket event
const io = req.app.get('io');
const matchData = {
  ball,
  score: {
    runs: innings.totalRuns,
    wickets: innings.totalWickets,
    overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
  },
  striker: strikerEntry,
  bowler: bowlerEntry,
  inningsComplete
};

io.to(`match:${match._id}`).emit('match:ball', matchData);

// Emit specific cricket event for OBS overlay
if (ball.isSix) {
  io.to(`match:${match._id}`).emit('cricket:6', { type: '6', match: matchData });
} else if (ball.isFour) {
  io.to(`match:${match._id}`).emit('cricket:4', { type: '4', match: matchData });
}

// Emit cricket event for extras (wide, noball)
if (extras.type === 'wide') {
  io.to(`match:${match._id}`).emit('cricket:wide', { type: 'wide', match: matchData });
} else if (extras.type === 'noball') {
  io.to(`match:${match._id}`).emit('cricket:noball', { type: 'noball', match: matchData });
}
```

**Lines 454-455 - In recordWicket function, add wicket events (after line 453)**

```javascript
// Emit socket event
const io = req.app.get('io');
const wicketData = {
  ball,
  dismissal: {
    type: dismissalType,
    playerOut: playerOutId,
    fielder: fielderId
  },
  score: {
    runs: innings.totalRuns,
    wickets: innings.totalWickets,
    overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
  },
  inningsComplete
};

io.to(`match:${match._id}`).emit('match:wicket', wicketData);

// Emit cricket event for OBS overlay
io.to(`match:${match._id}`).emit('cricket:out', { type: 'out', match: wicketData });
io.to(`match:${match._id}`).emit('cricket:wicket', { type: 'wicket', match: wicketData });
```

---

## Socket Events Emitted by Backend

### From recordBall function:
- `match:ball` - Standard ball update
- `cricket:4` - When 4 runs scored
- `cricket:6` - When 6 runs scored
- `cricket:wide` - When wide bowled
- `cricket:noball` - When no-ball bowled

### From recordWicket function:
- `match:wicket` - Standard wicket update
- `cricket:out` - When batsman dismissed
- `cricket:wicket` - When wicket falls

---

## Socket Events Received by ScoreCardOverlay

All cricket events trigger animation in ScoreCard component:

```javascript
socket.on('cricket:4', handleCricketEvent);
socket.on('cricket:6', handleCricketEvent);
socket.on('cricket:out', handleCricketEvent);
socket.on('cricket:noball', handleCricketEvent);
socket.on('cricket:wide', handleCricketEvent);
socket.on('cricket:wicket', handleCricketEvent);
socket.on('match:update', handleCricketEvent);
```

Each event sets `lastEvent` state which triggers animation for 2 seconds.

---

## State Management Flow

```
User clicks button
    ↓
showScoreOverlay = !showScoreOverlay
    ↓
If true:
  - ScoreCardOverlay component mounts
  - Fetches match data
  - Joins match socket room
  - Listens for cricket events
    ↓
If false:
  - ScoreCardOverlay component unmounts
  - Leaves match socket room
  - Cleans up listeners
```

---

## Component Props

### ScoreCardOverlay
```jsx
<ScoreCardOverlay 
  matchId={id}  // Required: Match ID from URL params
/>
```

### ScoreCard (used by ScoreCardOverlay)
```jsx
<ScoreCard
  batsmanOne={matchData.batsmanOne}
  batsmanTwo={matchData.batsmanTwo}
  bowler={matchData.bowler}
  bowlingTeam={matchData.bowlingTeam}
  battingTeam={matchData.battingTeam}
  score={matchData.score}
  wickets={matchData.wickets}
  overs={matchData.overs}
  target={matchData.target}
  tournament={matchData.tournament}
  lastEvent={lastEvent}  // Triggers animation
/>
```

---

## CSS Classes Used

### Button States
- `.bg-gray-700` - Overlay OFF (inactive)
- `.bg-green-600` - Overlay ON (active)
- `.hover:bg-gray-600` - Hover when off
- `.hover:bg-green-700` - Hover when on
- `.transition-all` - Smooth color change

### Layout
- `.text-center` - Center align
- `.flex` - Flex container
- `.items-center` - Vertical center
- `.justify-center` - Horizontal center
- `.gap-4` - Space between LIVE and button
- `.mb-8` - Bottom margin

---

## Testing Code Snippets

### Verify button renders
```javascript
// In browser console on LiveScorePage
document.querySelectorAll('button');
// Should see button with text "Overlay OFF" or "✓ Overlay ON"
```

### Verify socket events
```javascript
// In browser console (requires SocketContext access)
// Listen for cricket events
socket.on('cricket:4', (data) => console.log('FOUR!', data));
socket.on('cricket:6', (data) => console.log('SIX!', data));
socket.on('cricket:out', (data) => console.log('OUT!', data));
```

### Test backend emission
```javascript
// In server test script
const io = app.get('io');
io.to(`match:${matchId}`).emit('cricket:4', { type: '4', match: testData });
```

---

## Debugging Checklist

**Button Issues:**
- [ ] Check `client/src/pages/matches/LiveScorePage.jsx` line 6 has import
- [ ] Check line 16 has `showScoreOverlay` state
- [ ] Check line 134 has conditional render
- [ ] Check lines 140-155 have button code
- [ ] Check no syntax errors (eslint)

**Overlay Issues:**
- [ ] Check `client/src/pages/overlay/ScoreCardOverlay.jsx` accepts `matchId` prop
- [ ] Check socket connection active
- [ ] Check match data fetching from API
- [ ] Check console for network errors

**Backend Issues:**
- [ ] Check `server/src/controllers/scoringController.js` has cricket event emissions
- [ ] Check recordBall function emits cricket:4, cricket:6, cricket:wide, cricket:noball
- [ ] Check recordWicket function emits cricket:out, cricket:wicket
- [ ] Check socket.io server initialized
- [ ] Check match rooms broadcasting correctly

---

## Browser DevTools Commands

### Check socket events
```javascript
// Add listener to see all events
socket.onAny((eventName, ...data) => {
  if (eventName.includes('cricket')) {
    console.log(`[${eventName}]`, data);
  }
});
```

### Check component state
```javascript
// In React DevTools, find LiveScorePage
// Look for:
// - showScoreOverlay = boolean
// - match = object
// - loading = boolean
```

### Check overlay visibility
```javascript
// In console
document.querySelector('[style*="position: fixed"]')
// Should exist when overlay ON
```

---

## Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| Button not visible | Check import and className syntax |
| Overlay doesn't show | Check matchId being passed as prop |
| Events don't animate | Check socket events emitted from backend |
| Overlay stuck on screen | Refresh page or check toggle button |
| Performance issues | Check if overlay unmounting on toggle |

---

## Version Info

- React: 18+
- Framer Motion: 11+
- Socket.io-client: 4+
- Node.js: 22+
- Express: 4+

---

## File Sizes

| File | Lines | Change |
|------|-------|--------|
| LiveScorePage.jsx | 304 | +7 lines added |
| ScoreCardOverlay.jsx | 130 | 1 line modified |
| scoringController.js | 1348 | +22 lines added |

Total code added: ~30 lines for complete implementation

---

## Related Files (Reference)

- `client/src/components/ScoreCard.jsx` - Animation component
- `client/src/components/ScoreCard.css` - Styling
- `client/src/context/SocketContext.jsx` - Socket provider
- `server/src/socket/index.js` - Socket setup
- `server/src/routes/scoring.js` - Scoring routes

---

## Deployment Checklist

- [ ] All 3 files updated with correct code
- [ ] No syntax errors in modified files
- [ ] Import paths are correct
- [ ] Server restarted
- [ ] Client rebuilt
- [ ] Tested button toggle
- [ ] Tested socket events
- [ ] Tested OBS integration
- [ ] Tested on mobile device
