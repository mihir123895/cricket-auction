# Quick Testing Reference Card

## Run Seed Script
```bash
cd server
node src/scripts/seed.js
```

## Login Credentials
```
Admin:           admin@example.com / password123
Auctioneer:      auctioneer@example.com / password123
Scorer:          scorer@example.com / password123
Team Owner:      teamowner@example.com / password123
Viewer:          viewer@example.com / password123
```

## Test Data Created
- ✅ 1 Tournament (IPL 2024)
- ✅ 5 Teams (MI, CSK, DC, KKR, RR)
- ✅ 20 Players (4 per team)
- ✅ 1 Auction (ready to start)
- ✅ 5 Matches (1 live, 1 completed, 3 upcoming)

## Key Features to Test

### 🛒 Auction Management
- [ ] Login as Auctioneer
- [ ] Initialize auction
- [ ] Start auction
- [ ] Conduct bidding (Team Owner bidding)
- [ ] Sell/Unsold players
- [ ] **End auction manually** (NEW - Auctioneer can now end)
- [ ] View auction results

### 🎮 Match Operations
- [ ] Login as Scorer
- [ ] Conduct toss
- [ ] Set playing XI (11 per team)
- [ ] **Start match manually** (NEW - Auctioneer can now start)
- [ ] Update live score
- [ ] Set match result
- [ ] Award Man of the Match

### 📊 Reports & PDFs
- [ ] Download Players Report (with photos)
- [ ] Download Team Squad PDF
- [ ] Download All Squads PDF
- [ ] Verify photos are medium-sized and recognizable
- [ ] Check photo quality and visibility

### 📈 Statistics & Analytics
- [ ] View player stats (batting, bowling)
- [ ] Check team standings
- [ ] View awards (Orange Cap, Purple Cap)
- [ ] Review match scorecards

### 🔐 Role-Based Access
- [ ] Admin - Full access
- [ ] Auctioneer - Auction + Match control
- [ ] Scorer - Match operations
- [ ] Team Owner - Bidding only
- [ ] Viewer - Read-only access

## Common API Endpoints

```bash
# Get Tournament
GET /api/tournaments/:tournamentId

# Get Auction Status
GET /api/auctions/tournament/:tournamentId/status

# Start Auction
PUT /api/auctions/tournament/:tournamentId/start

# End Auction (NEW - now allows auctioneer)
PUT /api/auctions/tournament/:tournamentId/end

# Start Match (NEW - now allows auctioneer)
POST /api/matches/:matchId/start

# Get Match
GET /api/matches/:matchId

# Download Reports
GET /api/reports/players/:tournamentId
GET /api/reports/team/:teamId/squad
GET /api/reports/tournament/:tournamentId/all-squads
```

## Expected Results After Seed

### Tournament
- Name: IPL 2024
- Status: auction_pending
- Teams: 5
- Players: 20
- Matches: 5

### Teams
| Team | Short | Budget | Spent | Remaining |
|------|-------|--------|-------|-----------|
| MI | MI | 1Cr | Varies | Varies |
| CSK | CSK | 1Cr | Varies | Varies |
| DC | DC | 1Cr | Varies | Varies |
| KKR | KKR | 1Cr | Varies | Varies |
| RR | RR | 1Cr | Varies | Varies |

### Matches Status
- 3 Upcoming matches
- 1 Live match
- 1 Completed match

## Photos/Images Used
- Player photos: Real cricketers from Wikipedia
- Team logos: Official IPL team logos
- Sizes: Photos are 50px×50px (medium) in PDFs

## Troubleshooting

**Nothing happens when running seed?**
- Check MongoDB is running
- Verify .env has MONGODB_URI

**Photos not showing in PDFs?**
- They're served from external URLs
- Fallback to placeholder boxes if URL fails

**Can't login?**
- Verify credentials match exactly
- Check user role permissions

**Match/Auction not starting?**
- Check all prerequisites (XI set, toss done)
- Verify user has correct role

## Next Steps

After testing, you can:
1. Review which features need adjustment
2. Add more test data if needed
3. Modify player data for specific scenarios
4. Update team budgets or player prices
5. Create additional tournaments

---
Last Updated: January 29, 2026
