# Scoring Panel - Quick Fix Guide

## 🔧 Scorecard Layout Not Showing - Troubleshooting

### ✅ Step 1: Check You're Using Correct Port

**WRONG:** `http://localhost:3000/admin/scoring/...`
**CORRECT:** `http://localhost:5173/admin/scoring/...`

Vite dev server runs on **port 5173**, not 3000.

---

### ✅ Step 2: Make Sure Both Servers Running

#### Check Backend Server (Port 5000)
```bash
# Terminal 1 - Backend
cd server
npm run dev

# Should show:
# Socket.io handlers initialized
# listening on *:5000
```

#### Check Frontend Server (Port 5173)
```bash
# Terminal 2 - Frontend
cd client
npm run dev

# Should show:
# Vite v5.x.x
# Local: http://localhost:5173/
```

---

### ✅ Step 3: Access Scoring Panel

**Correct URL Format:**
```
http://localhost:5173/admin/scoring/[MATCH_ID]
```

**Example:**
```
http://localhost:5173/admin/scoring/697b676e2349c87803669b74
```

---

### ✅ Step 4: You Should See

**Once Page Loads:**
1. ✅ Back button
2. ✅ "Live Scoring" heading with match info
3. ✅ Score display: `0/0 (0.0 overs)`
4. ✅ Scoring buttons (0,1,2,3,4,5,6)
5. ✅ Extras buttons (WD, NB, Bye, LB)
6. ✅ Wicket buttons (Bowled, Caught, etc.)
7. ✅ Batting Lineup section
8. ✅ Bowling Lineup section

---

### 🔍 If Scorecard Still Not Showing

**Check 1: DevTools Console (F12)**
```
Press F12 → Console tab
Look for errors like:
- "Failed to load match"
- "Cannot GET /api/matches/..."
- "Socket connection failed"
```

**Check 2: Network Tab (F12)**
```
F12 → Network tab
Reload page
Look for failed requests (red X)
Especially: /api/matches/[ID]
```

**Check 3: Match ID is Valid**
```
Make sure match ID exists
Get valid ID from:
- Admin Dashboard
- Matches list
- Previous URL that worked
```

---

### 💡 Quick Checklist

- [ ] Using port **5173** (not 3000, not 3001)
- [ ] Backend server running on **5000**
- [ ] Frontend server running on **5173**
- [ ] Match ID is **valid and exists**
- [ ] **No errors in F12 console**
- [ ] **No failed requests in Network tab**

---

### 🚀 Complete Setup (If Nothing Works)

```bash
# Step 1: Kill all running processes
# (Ctrl+C in all terminals)

# Step 2: Clear cache
cd client && npm run clean

# Step 3: Reinstall dependencies
npm install

# Step 4: Start backend
cd ../server && npm run dev

# Step 5: Start frontend (new terminal)
cd ../client && npm run dev

# Step 6: Open in browser
http://localhost:5173/admin/scoring/697b676e2349c87803669b74
```

---

### ⚡ Expected Behavior

**After Setup Complete:**

1. Page loads (no blank page)
2. "Live Scoring" title appears
3. Score shows: `0/0 (0.0 overs)`
4. All buttons visible and clickable
5. If innings not setup: Setup form appears
6. If innings ready: Batting/Bowling lineup shows

---

### 🎯 Most Common Issue

**99% of cases: Wrong port**

Make sure you see:
```
http://localhost:5173/...
```

NOT:
```
http://localhost:3000/...  ❌
http://localhost:5000/...  ❌
http://localhost:8080/...  ❌
```

---

## Need Help?

1. What error message do you see? (F12 → Console)
2. What does the page show? (blank, loading, partial)
3. Are both servers running?
4. Check exact URL you're using

Reply with these and I'll fix it! 🚀
