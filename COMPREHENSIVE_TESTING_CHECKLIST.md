# Comprehensive Testing Checklist

Use this checklist to systematically test all features after running the seed script.

## Pre-Testing Setup
- [ ] Run: `node src/scripts/seed.js`
- [ ] Server running on http://localhost:5000 (or your port)
- [ ] Frontend running on http://localhost:5173 (or your port)
- [ ] MongoDB is active

---

## 1. AUTHENTICATION & AUTHORIZATION (5 min)

### User Login
- [ ] Admin can login with admin@example.com
- [ ] Auctioneer can login with auctioneer@example.com
- [ ] Scorer can login with scorer@example.com
- [ ] Team Owner can login with teamowner@example.com
- [ ] Viewer can login with viewer@example.com

### Role-Based Access
- [ ] Admin can access admin dashboard
- [ ] Auctioneer can access auction controls
- [ ] Scorer can access match controls
- [ ] Team Owner sees their team options
- [ ] Viewer can only view, not edit

### Unauthorized Access
- [ ] Non-admin cannot access admin dashboard
- [ ] Non-auctioneer cannot start auction
- [ ] Non-scorer cannot conduct toss

---

## 2. TOURNAMENT MANAGEMENT (5 min)

### View Tournament
- [ ] Tournament page loads
- [ ] Shows "IPL 2024"
- [ ] Shows all 5 teams
- [ ] Shows tournament status
- [ ] Dates are displayed correctly

### Tournament Details
- [ ] Season: 2024
- [ ] Status: auction_pending
- [ ] Total matches: 70
- [ ] Start date: March 25, 2024
- [ ] End date: June 2, 2024

---

## 3. TEAM & PLAYER MANAGEMENT (10 min)

### View Teams
- [ ] 5 teams listed (MI, CSK, DC, KKR, RR)
- [ ] Team logos display correctly
- [ ] Team colors show in backgrounds
- [ ] Player count shows per team (4 each)

### Team Details
- [ ] Team name, short name, colors correct
- [ ] Budget: ₹1 Crore for each
- [ ] Squad list shows 4 players
- [ ] Player stats display

### View Players
- [ ] All 20 players listed
- [ ] Filter by role works (BAT, BOWL, AR, WK)
- [ ] Player photos show (medium size)
- [ ] Player categories show (A, B, C)
- [ ] Click player → shows detail page
- [ ] Detail page shows stats (batting, bowling)

### Player Details
- [ ] Name, photo, role displayed
- [ ] Category shown
- [ ] Batting stats: Runs, Matches, Average, SR
- [ ] Bowling stats: Wickets, Economy, Average
- [ ] Stats are populated with data

---

## 4. AUCTION MANAGEMENT (20 min) ⭐ NEW

### Initialize Auction (Admin/Auctioneer)
- [ ] Login as Auctioneer
- [ ] Navigate to auction
- [ ] Click "Initialize Auction"
- [ ] Auction created successfully
- [ ] Status changes to initialized
- [ ] All 20 players listed

### Start Auction (Admin/Auctioneer)
- [ ] Click "Start Auction"
- [ ] First player displays
- [ ] Timer starts (30 seconds)
- [ ] Current bid amount shows
- [ ] Base price displayed

### Bid on Players (Team Owner)
- [ ] Login as Team Owner
- [ ] Go to live auction
- [ ] Can see current bid
- [ ] Can place bid above base
- [ ] Bid history shows
- [ ] Bid amount validates

### Sell Player (Admin/Auctioneer)
- [ ] After bidding time, click "SELL"
- [ ] Player marked as sold
- [ ] Sold to highest bidder
- [ ] Team purse updates
- [ ] Move to next player
- [ ] Statistics update

### Mark Unsold (Admin/Auctioneer)
- [ ] For players with no bids
- [ ] Click "Mark Unsold"
- [ ] Player status changes
- [ ] Move to next player

### End Auction Manually ⭐ NEW
- [ ] Login as Auctioneer
- [ ] Click "End Auction" button
- [ ] All pending players marked unsold
- [ ] Auction status: completed
- [ ] Team purses finalized
- [ ] Results page shows summary

### Auction Results
- [ ] See all teams and their squads
- [ ] Total spent per team
- [ ] Remaining purse per team
- [ ] Sold/Unsold statistics
- [ ] Player prices shown

### Download Reports
- [ ] Download "Auction Report" PDF
- [ ] Shows all players and prices
- [ ] Team-wise breakdown included
- [ ] Statistics accurate

---

## 5. MATCH MANAGEMENT (20 min) ⭐ NEW

### View Matches
- [ ] All 5 matches listed
- [ ] Show team names
- [ ] Show match status (upcoming, live, completed)
- [ ] Show scheduled time

### Conduct Toss (Scorer)
- [ ] Login as Scorer
- [ ] Go to upcoming match
- [ ] Click "Conduct Toss"
- [ ] Select toss winner
- [ ] Select batting/bowling decision
- [ ] Toss confirmed

### Set Playing XI (Scorer)
- [ ] For both teams, select 11 players
- [ ] Must be exactly 11 per team
- [ ] Cannot select more or less
- [ ] Batsmen order editable
- [ ] Confirm selection

### Start Match Manually ⭐ NEW
- [ ] Login as Auctioneer (or Admin/Scorer)
- [ ] Go to match with XI set
- [ ] Click "Start Match" button
- [ ] Match status changes to "live"
- [ ] Match timer shows
- [ ] Live score page appears

### Update Live Score (Scorer)
- [ ] Current batsman/bowler show
- [ ] Can update runs
- [ ] Can add wickets
- [ ] Extras options work
- [ ] Ball-by-ball updates
- [ ] Score updates in real-time

### Complete Match
- [ ] After all overs/innings
- [ ] Click "End Match"
- [ ] Select winner
- [ ] Margin of victory
- [ ] Match marked completed

### Match Awards
- [ ] Select Man of the Match
- [ ] Award displayed on results
- [ ] Player stats update

### Match Results
- [ ] Winner shown correctly
- [ ] Margin of victory shown
- [ ] Scorecard accessible
- [ ] Team stats update

---

## 6. REPORTS & STATISTICS (15 min)

### Players Report PDF
- [ ] Navigate to Reports
- [ ] Click "Players Report"
- [ ] PDF downloads successfully
- [ ] Shows all 20 players
- [ ] Organized by category (A, B, C)
- [ ] **Photos visible (medium-sized)** ✓
- [ ] Can recognize player faces
- [ ] Player details: Name, Role, Category, Status

### Team Squad Report
- [ ] Click "Team Squad" for a team
- [ ] PDF downloads
- [ ] Shows team name and colors
- [ ] Lists all squad players
- [ ] **Photos visible for each player** ✓
- [ ] Prices shown for each player
- [ ] Role/category information included

### All Squads Report
- [ ] Click "All Squads Report"
- [ ] PDF downloads
- [ ] Shows all 5 teams
- [ ] Each team's squad listed
- [ ] **Photos visible** ✓
- [ ] Team budget information
- [ ] Total spending details

### Auction Report PDF
- [ ] Click "Auction Report"
- [ ] PDF downloads
- [ ] All players listed with prices
- [ ] Team-wise breakdown
- [ ] Statistics: Total spent, Average price
- [ ] Sold/Unsold counts

### Match Scorecard PDF
- [ ] From completed match
- [ ] Click "Download Scorecard"
- [ ] PDF shows full details
- [ ] Both innings data
- [ ] Player performances
- [ ] Match result

### Points Table
- [ ] Shows all 5 teams
- [ ] Rankings by points
- [ ] Matches played/won/lost
- [ ] Net run rate
- [ ] Updates correctly

### Player Statistics
- [ ] Batting leaders show
- [ ] Bowling leaders show
- [ ] All-rounder leaders show
- [ ] Stats update after matches
- [ ] Sorting works (by runs, wickets, etc.)

### Awards
- [ ] Orange Cap (highest runs)
- [ ] Purple Cap (most wickets)
- [ ] Man of the Match awards

---

## 7. DATA ACCURACY (10 min)

### Player Data
- [ ] All 20 players present
- [ ] Names spelled correctly
- [ ] Roles assigned correctly (BAT/BOWL/AR/WK)
- [ ] Categories correct (A/B/C)
- [ ] Photos loading from external URLs
- [ ] Stats populated with data

### Team Data
- [ ] All 5 teams present
- [ ] Team names correct
- [ ] Short names correct
- [ ] Colors displaying
- [ ] Logos loading
- [ ] Each has 4 players
- [ ] Budget: ₹1 Crore per team

### Auction Data
- [ ] All 20 players in auction
- [ ] Base prices by category correct
- [ ] Team purses initialized
- [ ] Status tracking accurate

### Match Data
- [ ] 5 matches created
- [ ] Teams assigned correctly
- [ ] Dates realistic
- [ ] Status distribution: 3 upcoming, 1 live, 1 completed

---

## 8. PDF PHOTO QUALITY (10 min) 📸

### Photo Visibility
- [ ] Players Report: Photos 50×50px, clearly visible
- [ ] Team Squad: Photos 55×55px, faces recognizable
- [ ] All Squads: Photos 40×40px, still clear
- [ ] No broken image placeholders
- [ ] Photos have proper borders

### Photo Loading
- [ ] External URLs work
- [ ] Fallback placeholders appear if image fails
- [ ] No timeout issues
- [ ] Photos refresh on page reload

### Photo Layout
- [ ] Photos don't overlap text
- [ ] Proper spacing maintained
- [ ] Headers don't cover photos
- [ ] Alignment is consistent
- [ ] Colors/contrast good

---

## 9. PERFORMANCE & STABILITY (5 min)

### Loading Times
- [ ] Tournament page loads < 2 seconds
- [ ] Player list loads < 2 seconds
- [ ] Matches load < 2 seconds
- [ ] Auction starts < 1 second
- [ ] PDFs generate < 5 seconds

### Real-time Updates (Socket.io)
- [ ] Auction updates broadcast to all users
- [ ] Match score updates appear live
- [ ] No lag in real-time data
- [ ] Connections remain stable

### Database
- [ ] Data persists after refresh
- [ ] No duplicate entries
- [ ] All relationships intact
- [ ] Foreign keys working

---

## 10. ROLE-SPECIFIC WORKFLOWS

### Admin Workflow
- [ ] Create/edit tournaments ✓
- [ ] Create/edit teams ✓
- [ ] Create/edit players ✓
- [ ] Manage auction ✓
- [ ] Manage matches ✓
- [ ] View all statistics ✓

### Auctioneer Workflow
- [ ] Conduct auction ✓
- [ ] Place bids (if allowed) ✓
- [ ] Sell/unsold players ✓
- [ ] **End auction manually** ✓ (NEW)
- [ ] **Start matches** ✓ (NEW)
- [ ] View auction reports ✓

### Scorer Workflow
- [ ] Conduct toss ✓
- [ ] Set playing XI ✓
- [ ] **Start match** ✓ (NEW)
- [ ] Update live scores ✓
- [ ] Add wickets/extras ✓
- [ ] Manage ball-by-ball ✓

### Team Owner Workflow
- [ ] View tournament ✓
- [ ] Place bids in auction ✓
- [ ] View team squad ✓
- [ ] Download team report ✓
- [ ] Cannot edit tournament/teams ✓

### Viewer Workflow
- [ ] View tournament details ✓
- [ ] View teams & players ✓
- [ ] View statistics ✓
- [ ] Cannot modify anything ✓

---

## 11. EDGE CASES & ERROR HANDLING

### Validation
- [ ] Cannot bid below base price
- [ ] Cannot start match without XI
- [ ] Cannot end match before completion
- [ ] Cannot create duplicate users
- [ ] Error messages display clearly

### Authorization Errors
- [ ] Non-admin cannot initialize auction
- [ ] Non-auctioneer cannot end auction
- [ ] Non-scorer cannot start match
- [ ] Proper 403 errors shown

### Data Errors
- [ ] Missing photos show fallback
- [ ] Invalid player data handled
- [ ] Network errors don't crash app

---

## 12. FEATURES READY TO REVIEW

After completing all tests, you can decide which features to keep, modify, or add:

### Core Features (Keep)
- [ ] Tournament management
- [ ] Team management
- [ ] Player registration
- [ ] Auction system
- [ ] Match management
- [ ] Statistics

### New Features (Tested)
- [ ] Auctioneer can end auction ✓
- [ ] Auctioneer can start match ✓
- [ ] Medium-sized player photos ✓
- [ ] Photo-enhanced PDFs ✓

### Features to Review
- [ ] Real-time scoring interface
- [ ] Mobile responsiveness
- [ ] Analytics dashboard
- [ ] Payment integration
- [ ] Email notifications
- [ ] SMS alerts

---

## Summary

**Total Test Time**: ~2-3 hours

- Authentication: 5 min
- Tournament/Teams/Players: 15 min
- Auction: 20 min
- Matches: 20 min
- Reports: 15 min
- Quality checks: 15 min
- Edge cases: 10 min
- Review: 10 min

---

## Sign-Off

After completing all tests:

- [ ] All tests passed ✓
- [ ] No critical bugs found ✓
- [ ] User experience satisfactory ✓
- [ ] Performance acceptable ✓
- [ ] Features meet requirements ✓

**Status**: Ready for Production / Needs Adjustments / Additional Features Needed

**Date**: ___________
**Tester**: ___________
**Notes**: _________________________________________________________

