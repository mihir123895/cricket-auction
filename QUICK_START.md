# Quick Start - ScoreCard Overlay Implementation

## 🚀 Get Started in 5 Minutes

### 1. Start the Backend
```bash
cd server
npm run dev
```
Should show: `Socket.io handlers initialized`

### 2. Start the Frontend
```bash
cd client
npm run dev
```
Should show: `Application running at http://localhost:5173`

### 3. Open Live Match Page
```
http://localhost:5173/match/:matchId
```
(Replace :matchId with actual match ID)

### 4. You Should See
```
[LIVE]  [Overlay OFF]
```

### 5. Click the Button
- Button becomes: `[✓ Overlay ON]` (green)
- ScoreCard appears at bottom
- Click again to toggle off

**Done! Now ready for cricket events!**

---

## 🎬 Test Cricket Events

### 1. Open Admin/Scoring Panel
```
http://localhost:5173/admin/scoring/:matchId
```

### 2. Record a 4-run Ball
- Click "Record Ball"
- Enter runs: 4
- Click Submit

### 3. Watch in LiveScorePage
- Overlay shows animation
- 4️⃣ FOUR (Gold emoji)
- Animation lasts 2 seconds
- Auto-clears

### 4. Try Other Events
- **6 Runs:** Sends `cricket:6` → Shows 6️⃣ SIX (Orange)
- **Wicket:** Records wicket → Shows 💥 WICKET (Red)
- **Wide:** Records wide → Shows 🎯 WIDE (Orange)
- **No-Ball:** Records no-ball → Shows ⚠️ NOBALL (Amber)

---

## 🖥️ Test with OBS

### 1. Open OBS Studio

### 2. Add Browser Source
- **Source:** Browser
- **URL:** `http://localhost:5173/match/:matchId`
- **Width:** 1920
- **Height:** 1080
- **FPS:** 60

### 3. Test Toggle
- Click button on LiveScorePage
- Watch overlay appear/disappear in OBS
- No refresh needed!

### 4. Test Events
- Record cricket event in admin
- Watch animation in OBS broadcast
- See live score updates

---

## ✅ Verify Everything Works

### Button Works?
```
Click button
↓
Should see color change (gray ↔ green)
```

### Overlay Shows?
```
Click button (ON)
↓
Should see ScoreCard at bottom
```

### Socket Connection?
```
Open DevTools (F12)
Console tab
↓
Look for socket events when cricket event occurs
```

### Animation Works?
```
Record cricket event
↓
Should see emoji animation for 2 seconds
```

---

## 🔧 Troubleshooting

### Button Not Showing?
```
1. Check console for errors (F12)
2. Hard refresh page (Ctrl+Shift+R)
3. Check file path in imports
```

### Overlay Not Appearing?
```
1. Check if socket is connected
2. Verify matchId in URL
3. Check console for fetch errors
```

### Events Not Animating?
```
1. Check backend is running (npm run dev)
2. Verify socket events in DevTools
3. Check browser console for errors
```

### OBS Not Capturing?
```
1. Check browser source URL is correct
2. Verify http:// (not https://)
3. Check IP address/localhost
4. Refresh OBS browser source
```

---

## 📱 Test on Mobile

### 1. Get Device IP
```bash
# On Windows
ipconfig
# Look for IPv4 Address (e.g., 192.168.1.100)

# On Mac/Linux
ifconfig
# Look for inet address
```

### 2. Access from Mobile
```
http://<YOUR_IP>:5173/match/:matchId
```

### 3. Test Button
- Should be responsive
- Touch to toggle
- Overlay should work

---

## 🎯 Key Things to Check

### Frontend Files
- ✅ `client/src/pages/matches/LiveScorePage.jsx` - Has button?
- ✅ `client/src/pages/overlay/ScoreCardOverlay.jsx` - Accepts matchId prop?
- ✅ Button changes color (gray ↔ green)?

### Backend Files
- ✅ `server/src/controllers/scoringController.js` - Has cricket events?
- ✅ recordBall emits cricket:4, cricket:6?
- ✅ recordWicket emits cricket:out, cricket:wicket?

### Socket Events
- ✅ Server listens to match rooms?
- ✅ ScoreCardOverlay listens to cricket events?
- ✅ Events propagate to OBS layer?

---

## 📊 Expected Output

### Console (when server starts)
```
Socket.io handlers initialized
listening on *:5000
```

### Console (when client starts)
```
Vite v5.x.x
Local:     http://localhost:5173/
```

### Console (when joining match)
```
Socket connected
[socket-id] joined match:[matchId]
```

### Console (when cricket event)
```
[Cricket Event] {type: '6', match: {...}}
ANIMATION START: 6
ANIMATION END: 6
```

---

## 🎬 Demo Scenario

### Setup
1. Start server and client
2. Open two browser tabs:
   - Tab 1: `http://localhost:5173/match/123` (LiveScorePage)
   - Tab 2: `http://localhost:5173/admin/scoring/123` (Admin Panel)

### Script
1. On Tab 1: Click button → "✓ Overlay ON"
2. On Tab 2: Record 6 runs → Submit
3. On Tab 1: See 6️⃣ animation
4. On Tab 2: Record wicket → Submit  
5. On Tab 1: See 💥 animation
6. On Tab 1: Click button → "Overlay OFF"

### Result
✅ Everything works!

---

## 🔄 File Structure

```
cricket/
├── client/
│   └── src/
│       ├── pages/
│       │   └── matches/
│       │       └── LiveScorePage.jsx ✅ Button added
│       └── overlay/
│           └── ScoreCardOverlay.jsx ✅ Props updated
│
└── server/
    └── src/
        └── controllers/
            └── scoringController.js ✅ Events added
```

---

## 📚 Documentation

| File | Purpose |
|------|---------|
| FINAL_SUMMARY.md | Complete overview |
| SCORECARD_OVERLAY_SETUP.md | Technical setup |
| SCORECARD_BUTTON_GUIDE.md | Visual guide |
| CODE_REFERENCE.md | Code snippets |
| SYSTEM_ARCHITECTURE.md | System design |
| QUICK_START.md | This file |

---

## 🎓 What Changed?

### Before
```
[LIVE]
Team scores
Squads
(No overlay control)
```

### After
```
[LIVE]  [Overlay OFF] ← NEW
Team scores
Squads
(ScoreCard overlay when toggled on)
```

---

## 🎯 Success Metrics

✅ Button appears next to LIVE indicator
✅ Button toggles between "Overlay OFF" and "✓ Overlay ON"
✅ ScoreCard overlay appears/disappears
✅ Cricket events trigger animations
✅ Animations last 2 seconds and auto-clear
✅ OBS captures overlay when ON
✅ Works on mobile and desktop
✅ No console errors

---

## 💡 Tips & Tricks

### Debugging
```javascript
// In browser console, check socket connection
console.log(window.socket); // Should show socket object

// Check React state
// Use React DevTools extension
```

### Performance
```javascript
// Monitor animations
performance.mark('animation-start');
// ... animation code ...
performance.mark('animation-end');
performance.measure('animation', 'animation-start', 'animation-end');
```

### Testing
```bash
# Test socket events with curl
curl -X POST http://localhost:5000/api/scoring/matchId/ball \
  -H "Content-Type: application/json" \
  -d '{"runs": 6}'
```

---

## 🚨 Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| "Cannot find module" | `npm install` in client/server |
| Port 5000 in use | `lsof -i :5000` (Mac) or `netstat -ano` (Windows) |
| Socket not connecting | Check CORS, check server running |
| Button not visible | Check React DevTools, check CSS |
| Overlay not showing | Check socket events in console |

---

## 📞 Need Help?

1. **Check Documentation:** Read the .md files in root
2. **Check Console:** F12 → Console tab for errors
3. **Check Network:** F12 → Network tab for API calls
4. **Check DevTools:** React DevTools extension for state

---

## ✨ Quick Checklist

- [ ] Server running (`npm run dev` in server folder)
- [ ] Client running (`npm run dev` in client folder)
- [ ] Browser open at localhost:5173/match/ID
- [ ] Button visible next to LIVE indicator
- [ ] Button toggles color when clicked
- [ ] ScoreCard appears when button is ON
- [ ] No errors in console (F12)
- [ ] Ready to test cricket events!

---

## 🎉 Ready to Go!

Everything is set up and ready. Start testing the cricket event animations and OBS integration!

**Happy Streaming! 📺🏏**
