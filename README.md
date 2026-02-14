# Cricket Tournament Management System

A complete, production-ready MERN stack web application for managing local cricket tournaments, including player auctions, live matches, scoring, points tables, and awards.

## Features

### Core Functionality
- **Tournament Management**: Create and manage tournaments with configurable formats (T10/T20/ODI)
- **Team Management**: Create teams, assign owners, upload logos, manage budgets
- **Player Management**: Add players with roles (BAT/BOWL/AR/WK), categories, base prices
- **Live Auction System**: Real-time bidding with Socket.io, auto-validation, bid history
- **Live Scoring**: Ball-by-ball scoring with real-time updates
- **Points Table**: Auto-calculated standings with NRR
- **Statistics**: Comprehensive player and team stats
- **Awards**: Orange Cap, Purple Cap, MVP, and more

### User Roles
- **Admin**: Full access to all features
- **Auctioneer**: Conduct and manage auctions
- **Team Owner**: Manage team, participate in auctions
- **Scorer**: Live match scoring
- **Viewer**: View public content

## Tech Stack

### Frontend
- React.js 18
- Tailwind CSS
- Socket.io Client
- React Router v6
- Axios
- Lucide Icons

### Backend
- Node.js
- Express.js
- Socket.io
- MongoDB with Mongoose
- JWT Authentication
- Cloudinary (file uploads)
- PDFKit (report generation)

## Project Structure

```
cricket/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── context/       # React contexts (Auth, Socket)
│   │   ├── layouts/       # Page layouts
│   │   ├── pages/         # Page components
│   │   │   ├── admin/     # Admin pages
│   │   │   ├── auth/      # Auth pages
│   │   │   ├── auction/   # Auction pages
│   │   │   ├── matches/   # Match pages
│   │   │   ├── players/   # Player pages
│   │   │   ├── teams/     # Team pages
│   │   │   └── tournaments/ # Tournament pages
│   │   └── services/      # API services
│   └── package.json
│
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/        # Database, Cloudinary config
│   │   ├── controllers/   # Route controllers
│   │   ├── middleware/    # Auth, validation, error handling
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API routes
│   │   └── socket/        # Socket.io handlers
│   └── package.json
│
└── README.md
```

## Installation

### Prerequisites
- Node.js 18+
- MongoDB
- Cloudinary account (for image uploads)

### Backend Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from example:
```bash
cp .env.example .env
```

4. Configure environment variables:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/cricket_tournament
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:3000
```

5. Start server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/updateprofile` - Update profile
- `PUT /api/auth/updatepassword` - Change password

### Tournaments
- `GET /api/tournaments` - List tournaments
- `GET /api/tournaments/:id` - Get tournament details
- `POST /api/tournaments` - Create tournament (Admin)
- `PUT /api/tournaments/:id` - Update tournament (Admin)
- `PUT /api/tournaments/:id/status` - Update status (Admin)
- `GET /api/tournaments/:id/standings` - Get points table
- `GET /api/tournaments/:id/stats` - Get statistics

### Teams
- `GET /api/teams/tournament/:id` - List teams
- `GET /api/teams/:id` - Get team details
- `GET /api/teams/:id/squad` - Get team squad
- `POST /api/teams` - Create team (Admin)
- `POST /api/teams/:id/logo` - Upload logo (Admin)

### Players
- `GET /api/players/tournament/:id` - List players
- `GET /api/players/:id` - Get player details
- `POST /api/players` - Add player (Admin)
- `POST /api/players/bulk-upload/:tournamentId` - CSV import (Admin)

### Auction
- `GET /api/auctions/tournament/:id` - Get auction
- `POST /api/auctions/tournament/:id/initialize` - Initialize (Admin)
- `PUT /api/auctions/tournament/:id/start` - Start auction
- `POST /api/auctions/tournament/:id/next-player` - Next player
- `POST /api/auctions/tournament/:id/bid` - Place bid
- `POST /api/auctions/tournament/:id/sell` - Sell player
- `POST /api/auctions/tournament/:id/unsold` - Mark unsold

### Matches
- `GET /api/matches/tournament/:id` - List matches
- `GET /api/matches/:id` - Get match details
- `GET /api/matches/:id/scorecard` - Get scorecard
- `GET /api/matches/:id/live` - Get live score
- `POST /api/matches` - Create match (Admin)
- `POST /api/matches/:id/toss` - Conduct toss
- `POST /api/matches/:id/start` - Start match

### Scoring
- `POST /api/scoring/:matchId/setup-innings` - Setup innings
- `POST /api/scoring/:matchId/ball` - Record ball
- `POST /api/scoring/:matchId/wicket` - Record wicket
- `POST /api/scoring/:matchId/end-innings` - End innings
- `POST /api/scoring/:matchId/undo` - Undo last ball

## Socket.io Events

### Auction Events
- `auction:started` - Auction started
- `auction:next_player` - New player for bidding
- `auction:bid` - New bid placed
- `auction:sold` - Player sold
- `auction:unsold` - Player unsold

### Match Events
- `match:started` - Match started
- `match:ball` - Ball bowled
- `match:wicket` - Wicket fallen
- `match:innings_break` - Innings break
- `match:completed` - Match completed

## CSV Import Format

For bulk player upload, use this CSV format:

**Basic format (without photos):**
```csv
name,role,location,basePrice,battingStyle,bowlingStyle
Virat Kohli,BAT,Delhi,2000000,right_hand,right_arm_medium
Jasprit Bumrah,BOWL,Mumbai,1500000,right_hand,right_arm_fast
Hardik Pandya,AR,Baroda,1800000,right_hand,right_arm_medium
MS Dhoni,WK,Ranchi,1500000,right_hand,none
```

**With player photos (as URLs):**
```csv
name,role,location,basePrice,battingStyle,bowlingStyle,photo
Virat Kohli,BAT,Delhi,2000000,right_hand,right_arm_medium,https://example.com/virat.jpg
Jasprit Bumrah,BOWL,Mumbai,1500000,right_hand,right_arm_fast,https://example.com/bumrah.jpg
Hardik Pandya,AR,Baroda,1800000,right_hand,right_arm_medium,https://example.com/hardik.jpg
MS Dhoni,WK,Ranchi,1500000,right_hand,none,https://example.com/dhoni.jpg
```

**Note:** The `photo` column is optional. If provided, it should contain valid image URLs. Supported column names: `photo`, `Photo`, `photoUrl`, or `photo_url`.

## Deployment

### Production Build

Frontend:
```bash
cd client
npm run build
```

Backend:
```bash
cd server
npm start
```

### Environment Variables for Production
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Configure proper `MONGODB_URI`
- Set correct `CLIENT_URL` for CORS

## License

MIT License

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.
