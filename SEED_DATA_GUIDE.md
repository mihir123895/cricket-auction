# Seed Data Guide - Cricket Tournament Management System

This guide explains how to populate your database with dummy data for testing all functionalities.

## Overview

The seed script (`src/scripts/seed.js`) creates comprehensive test data including:
- **5 Test Users** (different roles)
- **1 Tournament** (IPL 2024)
- **5 Teams** (MI, CSK, DC, KKR, RR)
- **20 Players** (4 per team with realistic stats)
- **1 Auction** (with all players)
- **5 Matches** (various statuses: upcoming, live, completed)

## How to Run

### Step 1: Make sure your server is not running
Stop any running instance of your Node.js server.

### Step 2: Run the seed script
```bash
cd server
node src/scripts/seed.js
```

### Step 3: Wait for completion
The script will:
1. Connect to MongoDB
2. Clear existing data
3. Create all test data
4. Display summary with credentials

## Test Credentials

After running the seed script, use these credentials to login:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | password123 | Admin |
| auctioneer@example.com | password123 | Auctioneer |
| scorer@example.com | password123 | Scorer |
| teamowner@example.com | password123 | Team Owner |
| viewer@example.com | password123 | Viewer |

## What Gets Created

### Users (5)
- **Admin**: Full system access, can manage everything
- **Auctioneer**: Can conduct auctions, end auctions, manage auction flow
- **Scorer**: Can update match scores, conduct toss, start matches
- **Team Owner**: Can bid in auctions, manage team
- **Viewer**: Can view public data only

### Tournament
- **Name**: IPL 2024
- **Season**: 2024
- **Status**: auction_pending (ready to start auction)
- **Total Matches**: 70
- **Dates**: March 25 - June 2, 2024

### Teams (5)
1. **Mumbai Indians (MI)** - Blue (#004687)
2. **Chennai Super Kings (CSK)** - Yellow (#FFDE00)
3. **Delhi Capitals (DC)** - Blue (#005DAA)
4. **Kolkata Knight Riders (KKR)** - Purple (#3A225D)
5. **Rajasthan Royals (RR)** - Pink (#E4405F)

Each team has:
- Budget: ₹1 Crore
- Squad: 4 players each
- Logo and colors

### Players (20)
Realistic player data including:
- Famous cricket players (Virat Kohli, Rohit Sharma, MS Dhoni, etc.)
- Roles: Batsman (BAT), Bowler (BOWL), All-rounder (AR), Wicket-keeper (WK)
- Categories: A (Premium), B (Mid), C (Basic)
- Stats: Runs, wickets, averages, strike rates
- Photos: Real player photos from Wikipedia

### Auction
- Status: Ready for testing
- All 20 players listed
- Team purses configured
- Base prices set by category

### Matches (5)
- 1 **Upcoming** match
- 1 **Live** match (in progress)
- 3 **Completed** matches (with results)

## Features You Can Test

### 1. Authentication & Authorization
- Login with different roles
- Check role-based access control
- Test unauthorized access

### 2. Tournament Management
- View tournament details
- Check tournament status
- View team & player lists

### 3. Auction Flow
- **Initialize Auction** (Admin/Auctioneer)
- **Start Auction** (Admin/Auctioneer)
- **Place Bids** (Team Owners)
- **Sell Players** (Admin/Auctioneer)
- **Mark Unsold** (Admin/Auctioneer)
- **End Auction** (Admin/Auctioneer) ← NEW!
- View auction results and statistics

### 4. Match Management
- **Conduct Toss** (Scorer)
- **Set Playing XI** (Scorer)
- **Start Match Manually** (Admin/Auctioneer/Scorer) ← NEW!
- Update live scores
- Set match result
- Award Man of the Match
- Abandon match

### 5. Reports & Statistics
- **Players Report PDF** - View with photos (medium size)
- **Team Squad PDF** - Download squad with photos
- **All Squads PDF** - Tournament-wide squad compilation
- **Auction Report PDF** - Auction statistics
- **Match Scorecard PDF** - Match details
- **Points Table** - Tournament standings
- **Player Statistics** - Batting & bowling stats
- **Awards** - Orange Cap, Purple Cap, MVP

### 6. Player Management
- View all players
- Filter by role and category
- Sort by stats
- View player detail pages with stats

### 7. Team Management
- View all teams
- Check team budgets and remaining purse
- View squad composition
- Download squad PDFs

## Testing Recommendations

### Priority Order
1. **Test Authentication** - Login with each role
2. **Test Auction Flow** - Conduct full auction
3. **Test Match Operations** - Start and manage matches
4. **Test Reports** - Generate and download PDFs
5. **Test Statistics** - View leaderboards and stats

### Test Scenarios

**Scenario 1: Complete Auction (30 mins)**
1. Login as Auctioneer
2. Initialize auction
3. Start auction
4. Place bids (as Team Owner)
5. Sell/Unsold players
6. End auction manually
7. View results

**Scenario 2: Live Match (20 mins)**
1. Login as Scorer
2. Conduct toss
3. Set playing XI for both teams
4. Start match manually
5. Update scores (via API or UI)
6. Complete match
7. Award Man of the Match

**Scenario 3: Generate Reports (15 mins)**
1. Download Players Report PDF
2. Download Team Squad PDFs
3. Download All Squads PDF
4. Verify photos are visible (medium size)
5. Check data accuracy

## Resetting Data

To reset and start fresh:
```bash
node src/scripts/seed.js
```

This will clear all data and recreate the same test dataset.

## Notes

- Photos are fetched from Cloudinary demo account (public domain images)
- All prices are in Indian Rupees (₹)
- Statistics are randomly generated for variety
- Teams are pre-populated with players and squads
- Auction is pre-created but not yet started

## Troubleshooting

**Error: Cannot connect to MongoDB**
- Check your `.env` file has correct `MONGODB_URI`
- Ensure MongoDB is running
- Check network connectivity

**Error: Models not found**
- Verify all model files exist in `src/models/`
- Check imports in seed.js

**Error: Timeout**
- Give the script more time
- Check internet for downloading photos
- Increase Node.js timeout if needed

## What's New in This Version

✅ Automatic role-based user creation
✅ 5 teams with realistic IPL data
✅ 20 players with stats and photos
✅ Pre-configured auction system
✅ Match data with various statuses
✅ Comprehensive dummy statistics
✅ Ready for immediate testing
