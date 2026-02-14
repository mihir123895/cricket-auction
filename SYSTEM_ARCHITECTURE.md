# ScoreCard Overlay - System Architecture

## Complete System Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         LIVE MATCH BROADCAST SYSTEM                         │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React App)                              │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ LiveScorePage Component                                              │   │
│  ├──────────────────────────────────────────────────────────────────────┤   │
│  │                                                                       │   │
│  │  [LIVE]  [Overlay OFF] ← Button                                      │   │
│  │                                                                       │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │ Main Content                                                │    │   │
│  │  │ • Teams & Scores                                            │    │   │
│  │  │ • Squad Lists                                               │    │   │
│  │  │ • Match Stats                                               │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  │                                                                       │   │
│  │  State: showScoreOverlay = true/false                               │   │
│  │                                                                       │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │ {showScoreOverlay && <ScoreCardOverlay matchId={id} />}    │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  │         ↓                                                             │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │ ScoreCardOverlay (when ON)                                  │    │   │
│  │  ├─────────────────────────────────────────────────────────────┤    │   │
│  │  │                                                              │    │   │
│  │  │  • Fetch match data from API                               │    │   │
│  │  │  • Join match socket room                                  │    │   │
│  │  │  • Listen for cricket events                               │    │   │
│  │  │  • Pass lastEvent to ScoreCard                             │    │   │
│  │  │                                                              │    │   │
│  │  │  ┌──────────────────────────────────────────────────────┐   │    │   │
│  │  │  │ ScoreCard Component                                 │   │    │   │
│  │  │  ├──────────────────────────────────────────────────────┤   │    │   │
│  │  │  │ Batsman Info • Bowler Info • Score • Overs          │   │    │   │
│  │  │  │                                                       │   │    │   │
│  │  │  │ Cricket Event Animation (lastEvent prop)            │   │    │   │
│  │  │  │ • 4️⃣ FOUR (Gold)                                     │   │    │   │
│  │  │  │ • 6️⃣ SIX (Orange)                                    │   │    │   │
│  │  │  │ • 💀 OUT (Dark Red)                                   │   │    │   │
│  │  │  │ • 💥 WICKET (Red)                                     │   │    │   │
│  │  │  │ • 🎯 WIDE (Orange)                                    │   │    │   │
│  │  │  │ • ⚠️ NOBALL (Amber)                                    │   │    │   │
│  │  │  │ [Auto-clear after 2 seconds]                          │   │    │   │
│  │  │  └──────────────────────────────────────────────────────┘   │    │   │
│  │  │                                                              │    │   │
│  │  │  Socket Listeners:                                          │    │   │
│  │  │  ├─ cricket:4                                               │    │   │
│  │  │  ├─ cricket:6                                               │    │   │
│  │  │  ├─ cricket:out                                             │    │   │
│  │  │  ├─ cricket:wicket                                          │    │   │
│  │  │  ├─ cricket:wide                                            │    │   │
│  │  │  └─ cricket:noball                                          │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
                                      ↑
                                      │ Socket Events
                                      │
┌──────────────────────────────────────────────────────────────────────────────┐
│                           BACKEND (Node.js/Express)                         │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ Scoring Flow                                                         │   │
│  ├──────────────────────────────────────────────────────────────────────┤   │
│  │                                                                       │   │
│  │  POST /api/scoring/:matchId/ball                                    │   │
│  │  └─→ recordBall() controller                                         │   │
│  │      ├─ Update match data                                            │   │
│  │      ├─ Save to MongoDB                                              │   │
│  │      └─ Emit socket events:                                          │   │
│  │          ├─ match:ball (to all viewers)                              │   │
│  │          ├─ cricket:4 (if 4 runs)     ──────────┐                   │   │
│  │          ├─ cricket:6 (if 6 runs)     ──────────┤                   │   │
│  │          ├─ cricket:wide (if wide)    ──────────┼──→ Socket Room    │   │
│  │          └─ cricket:noball (if nball) ──────────┤    match:${id}    │   │
│  │                                                   │                   │   │
│  │  POST /api/scoring/:matchId/wicket              │                   │   │
│  │  └─→ recordWicket() controller                   │                   │   │
│  │      ├─ Update match data                        │                   │   │
│  │      ├─ Save to MongoDB                          │                   │   │
│  │      └─ Emit socket events:                      │                   │   │
│  │          ├─ match:wicket (to all viewers)        │                   │   │
│  │          ├─ cricket:out (OBS event) ────────────┤                   │   │
│  │          └─ cricket:wicket (OBS event) ─────────┘                   │   │
│  │                                                                       │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ Socket.io Server                                                     │   │
│  ├──────────────────────────────────────────────────────────────────────┤   │
│  │                                                                       │   │
│  │  io.to(`match:${matchId}`).emit('cricket:4', {...})                 │   │
│  │  io.to(`match:${matchId}`).emit('cricket:6', {...})                 │   │
│  │  io.to(`match:${matchId}`).emit('cricket:out', {...})               │   │
│  │  io.to(`match:${matchId}`).emit('cricket:wicket', {...})            │   │
│  │  io.to(`match:${matchId}`).emit('cricket:wide', {...})              │   │
│  │  io.to(`match:${matchId}`).emit('cricket:noball', {...})            │   │
│  │                                                                       │   │
│  │  Broadcasts to all connected clients in room                         │   │
│  │                                                                       │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ Database (MongoDB)                                                   │   │
│  ├──────────────────────────────────────────────────────────────────────┤   │
│  │ Match Document                                                       │   │
│  │ ├─ innings1 { balls, score, wickets, ... }                          │   │
│  │ ├─ innings2 { balls, score, wickets, ... }                          │   │
│  │ ├─ currentInnings                                                    │   │
│  │ ├─ status                                                            │   │
│  │ └─ ... (other match fields)                                          │   │
│  │                                                                       │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘


┌──────────────────────────────────────────────────────────────────────────────┐
│                           OBS INTEGRATION                                    │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  OBS Browser Source                                                         │
│  └─ URL: http://server/match/:matchId                                      │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                                                                    │    │
│  │              LiveScorePage                                         │    │
│  │         [LIVE] [✓ Overlay ON]                                     │    │
│  │                                                                    │    │
│  │  Teams, Scores, Squads                                            │    │
│  │  (Main broadcast content)                                         │    │
│  │                                                                    │    │
│  │  ┌────────────────────────────────────────────────────────────┐   │    │
│  │  │ ScoreCard Overlay (transparent background)                │   │    │
│  │  │ • Batsman Info                                             │   │    │
│  │  │ • Bowler Info                                              │   │    │
│  │  │ • Score: 45/3                                              │   │    │
│  │  │ • Overs: 8.4                                               │   │    │
│  │  │ • Event Animation (when cricket event fires)               │   │    │
│  │  │   ↳ 6️⃣ SIX                                                  │   │    │
│  │  └────────────────────────────────────────────────────────────┘   │    │
│  │                                                                    │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  Broadcast Output (what viewers see)                                        │
│  ├─ Main content from live page                                            │
│  └─ ScoreCard overlay at bottom with real-time animations                  │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘


EVENT FLOW SEQUENCE
═══════════════════════════════════════════════════════════════════════════════

1. SCORER RECORDS CRICKET EVENT
   ↓
2. Backend: POST /api/scoring/:matchId/ball
   ├─ recordBall() updates match in DB
   ├─ Calculates runs, wickets, overs
   └─ Emits socket events
   ↓
3. Socket.io Server Broadcasts
   └─ io.to(`match:${id}`).emit('cricket:6', {...})
   ↓
4. Frontend Receives Event
   └─ ScoreCardOverlay socket listener catches 'cricket:6'
   ↓
5. State Update
   ├─ setLastEvent('6')
   └─ ScoreCard component receives prop: lastEvent='6'
   ↓
6. Animation Triggers
   ├─ Framer Motion animation starts
   ├─ 6️⃣ emoji displays
   ├─ Orange background
   └─ Scales/pulses for 2 seconds
   ↓
7. Auto-Clear
   └─ setTimeout(() => setLastEvent(null), 2000)
   ↓
8. Ready for Next Event
   └─ ScoreCard returns to normal state


BUTTON STATE TRANSITIONS
═══════════════════════════════════════════════════════════════════════════════

INITIAL STATE
│
├─ showScoreOverlay = false
├─ Button shows "Overlay OFF" (gray)
└─ ScoreCardOverlay component unmounted

    USER CLICKS BUTTON
    │
    ↓
TRANSITION STATE
│
├─ onClick={() => setShowScoreOverlay(!showScoreOverlay)}
├─ showScoreOverlay = true
└─ Component re-renders

    │
    ↓
ACTIVE STATE
│
├─ showScoreOverlay = true
├─ Button shows "✓ Overlay ON" (green)
└─ ScoreCardOverlay component mounted
   ├─ Fetches match data
   ├─ Joins socket room
   └─ Listens for cricket events

    USER CLICKS BUTTON AGAIN
    │
    ↓
TRANSITION STATE (REVERSE)
│
├─ onClick={() => setShowScoreOverlay(!showScoreOverlay)}
├─ showScoreOverlay = false
└─ Component re-renders

    │
    ↓
INACTIVE STATE
│
├─ showScoreOverlay = false
├─ Button shows "Overlay OFF" (gray)
└─ ScoreCardOverlay component unmounted
   ├─ Cleans up socket listeners
   └─ Leaves socket room


SOCKET EVENT LISTENER ARCHITECTURE
═══════════════════════════════════════════════════════════════════════════════

ScoreCardOverlay.jsx:

useEffect(() => {
  if (socket && matchId) {
    socket.emit('join:match', matchId);
    
    const handleCricketEvent = (data) => {
      console.log('[Cricket Event]', data);
      setMatchData(data.match || matchData);
      setLastEvent(data.type);
      
      // Auto-clear after animation
      setTimeout(() => setLastEvent(null), 2000);
    };
    
    socket.on('cricket:4', handleCricketEvent);      ← Listens for 4 runs
    socket.on('cricket:6', handleCricketEvent);      ← Listens for 6 runs
    socket.on('cricket:out', handleCricketEvent);    ← Listens for out
    socket.on('cricket:noball', handleCricketEvent); ← Listens for no-ball
    socket.on('cricket:wide', handleCricketEvent);   ← Listens for wide
    socket.on('cricket:wicket', handleCricketEvent); ← Listens for wicket
    socket.on('match:update', handleCricketEvent);   ← Listens for updates
    
    return () => {
      socket.emit('leave:match', matchId);
      // Clean up all listeners
      socket.off('cricket:4', handleCricketEvent);
      socket.off('cricket:6', handleCricketEvent);
      // ... etc
    };
  }
}, [matchId, socket]);


RENDERING HIERARCHY
═══════════════════════════════════════════════════════════════════════════════

<App>
  <Router>
    <Routes>
      <Route path="/match/:id" element={<LiveScorePage />}>
        
        <div className="min-h-screen bg-gray-900">
          {showScoreOverlay && <ScoreCardOverlay matchId={id} />}
          
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8 flex gap-4">
              <span>LIVE</span>
              <button onClick={() => setShowScoreOverlay(!showScoreOverlay)}>
                {showScoreOverlay ? '✓ Overlay ON' : 'Overlay OFF'}
              </button>
            </div>
            
            {/* Main content */}
            <Teams />
            <Scores />
            <Squads />
          </div>
        </div>
      </Route>
    </Routes>
  </Router>
</App>


DATA FLOW FOR CRICKET EVENT
═══════════════════════════════════════════════════════════════════════════════

User Action (Scorer):
  Records 6 runs off the ball
  └─→ Clicks "Submit Ball" in Scoring Panel
      └─→ POST /api/scoring/:matchId/ball
          └─→ { runs: 6, extras: { type: 'none' } }

Server Processing:
  recordBall() controller receives request
  ├─ Updates innings.totalRuns += 6
  ├─ Updates striker stats
  ├─ Updates bowler stats
  ├─ Saves match to database
  └─ Emits socket events
      ├─ io.to(`match:${id}`).emit('match:ball', {...})
      └─ io.to(`match:${id}`).emit('cricket:6', { type: '6', match: {...} })

Socket Broadcasting:
  Cricket:6 event sent to all connected clients in match room
  └─→ All subscribers receive event

Frontend Reception:
  ScoreCardOverlay socket listener catches event
  ├─ handleCricketEvent fires
  ├─ setLastEvent('6')
  ├─ setMatchData(data.match)
  └─ setTimeout(() => setLastEvent(null), 2000)

Component Update:
  ScoreCard receives props:
  ├─ lastEvent = '6' (triggers animation)
  └─ match = {...} (updates display)

Rendering:
  ScoreCard component:
  ├─ Renders base scorecard
  └─ Renders event animation overlay
      ├─ 6️⃣ emoji
      ├─ Orange background
      └─ Framer Motion scale/pulse animation

User Experience:
  Viewer sees:
  ├─ ScoreCard at bottom of page
  ├─ Event animation appears (6️⃣ SIX in orange)
  ├─ Animation plays for 2 seconds
  └─ Animation auto-clears
      └─ Ready for next event
