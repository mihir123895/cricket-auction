# ScoreCard Overlay Button - Quick Reference

## Button Location
Located on the LiveScorePage, right next to the LIVE indicator at the top.

```
╔════════════════════════════════════════╗
║  [LIVE]  [Overlay OFF]                 ║  ← Button here
╚════════════════════════════════════════╝
```

## Button States

### State 1: Overlay OFF (Initial)
```
┌─────────────────────┐
│   Overlay OFF       │  ← Gray button
└─────────────────────┘
• ScoreCardOverlay component unmounted
• OBS layer not visible
• No cricket event animations
```

### State 2: Overlay ON
```
┌─────────────────────┐
│ ✓ Overlay ON        │  ← Green button
└─────────────────────┘
• ScoreCardOverlay component mounted
• OBS layer visible at bottom
• Cricket events trigger animations
```

## Complete Screen Layout

### Before Clicking Button
```
┌──────────────────────────────────┐
│      LIVE  [Overlay OFF]         │  ← Top bar
├──────────────────────────────────┤
│                                  │
│      Match Information           │  ← Main content
│      Teams, Scores, Squads      │
│                                  │
│                                  │
│                                  │
└──────────────────────────────────┘
```

### After Clicking Button (Overlay ON)
```
┌──────────────────────────────────┐
│    LIVE  [✓ Overlay ON]          │  ← Button now green
├──────────────────────────────────┤
│                                  │
│      Match Information           │  ← Main content
│      Teams, Scores, Squads      │  stays the same
│                                  │
│ ┌────────────────────────────┐   │
│ │  [ScoreCard at bottom]     │   │ ← Overlay component
│ │  With cricket animations  │   │   appears here
│ └────────────────────────────┘   │
└──────────────────────────────────┘
```

## Cricket Event Animations

When the overlay is ON, cricket events appear as animated overlays:

```
Example 1: 4 Runs
┌──────────────────┐
│      4️⃣ FOUR    │  ← Gold/Yellow background
│   (Animated)     │     Appears for 2 seconds
└──────────────────┘

Example 2: Wicket
┌──────────────────┐
│      💥 WICKET   │  ← Red background
│   (Animated)     │     Appears for 2 seconds
└──────────────────┘

Example 3: 6 Runs
┌──────────────────┐
│      6️⃣ SIX     │  ← Orange background
│   (Animated)     │     Appears for 2 seconds
└──────────────────┘
```

## Click Flow

```
User on LiveScorePage
         ↓
Sees [Overlay OFF] button
         ↓
Clicks button
         ↓
showScoreOverlay state → true
         ↓
Button becomes [✓ Overlay ON]
         ↓
ScoreCardOverlay component renders
         ↓
Overlay fetches match data
         ↓
Overlay listens to socket events
         ↓
Cricket events trigger animations
         ↓
User clicks button again
         ↓
showScoreOverlay state → false
         ↓
ScoreCardOverlay component unmounts
         ↓
Button returns to [Overlay OFF]
```

## OBS Integration

### Adding to OBS
1. Create Browser Source
2. URL: `http://your-server/match/:matchId`
3. Resolution: 1920x1080 (or custom)
4. Set to transparent background

### Result in OBS
- Main page content (teams, scores)
- When "Overlay ON" clicked:
  - ScoreCard appears at bottom
  - Cricket animations play
- When "Overlay OFF" clicked:
  - ScoreCard disappears
  - No overlay visible

### Live Broadcast Workflow
```
Admin Dashboard
     ↓
Open Live Match Page
     ↓
Click [Overlay OFF] button → becomes [✓ Overlay ON]
     ↓
OBS Browser Source shows ScoreCard at bottom
     ↓
Scoring officer records cricket event
     ↓
Overlay receives socket event
     ↓
Animation appears (4, 6, out, wicket, etc.)
     ↓
Animation auto-clears after 2 seconds
     ↓
Next cricket event shows up
     ↓
Admin clicks [✓ Overlay ON] button → becomes [Overlay OFF]
     ↓
ScoreCard disappears from broadcast
```

## Responsive Design

The button works on all screen sizes:

| Device | Button Appearance |
|--------|-------------------|
| Mobile (480px) | Full width responsive |
| Tablet (768px) | Inline with LIVE badge |
| Desktop (1920px) | Fixed size with gap spacing |

## Keyboard Accessibility

- Button is fully keyboard accessible
- Can be activated with Enter or Space key
- Screen readers announce button state

## Troubleshooting

### Button doesn't appear
- Check if ScoreCardOverlay component is imported
- Verify React component is rendering properly

### Overlay doesn't show when button clicked
- Check browser console for errors
- Verify matchId is passed correctly
- Ensure socket connection is active

### Cricket events don't animate
- Check socket is connected
- Verify backend is emitting cricket events
- Check browser console for socket errors

### Overlay stuck on screen
- Click button to toggle off
- Refresh page if stuck
- Clear browser cache

## Socket Events Received by Overlay

When overlay is ON, it listens for:
- `cricket:4` - 4 runs scored
- `cricket:6` - 6 runs scored  
- `cricket:out` - Batsman out
- `cricket:wicket` - Wicket fallen
- `cricket:wide` - Wide ball
- `cricket:noball` - No-ball

Each event triggers a 2-second animation.
