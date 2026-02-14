const jwt = require('jsonwebtoken');
const User = require('../models/User');

const setupSocketHandlers = (io) => {
  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        
        if (user && user.isActive) {
          socket.user = user;
        }
      }
      
      next();
    } catch (error) {
      // Allow connection even without auth for public viewers
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}${socket.user ? ` (${socket.user.email})` : ' (anonymous)'}`);

    // Join tournament room
    socket.on('join:tournament', (tournamentId) => {
      socket.join(`tournament:${tournamentId}`);
      console.log(`${socket.id} joined tournament:${tournamentId}`);
    });

    // Leave tournament room
    socket.on('leave:tournament', (tournamentId) => {
      socket.leave(`tournament:${tournamentId}`);
      console.log(`${socket.id} left tournament:${tournamentId}`);
    });

    // Join auction room
    socket.on('join:auction', (tournamentId) => {
      socket.join(`auction:${tournamentId}`);
      console.log(`${socket.id} joined auction:${tournamentId}`);
      
      // Emit current auction state to new joiner
      socket.emit('auction:joined', {
        tournamentId,
        message: 'Joined auction room'
      });
    });

    // Leave auction room
    socket.on('leave:auction', (tournamentId) => {
      socket.leave(`auction:${tournamentId}`);
      console.log(`${socket.id} left auction:${tournamentId}`);
    });

    // Bid request (authenticated users only)
    socket.on('auction:bid_request', async (data) => {
      if (!socket.user) {
        socket.emit('error', { message: 'Authentication required for bidding' });
        return;
      }

      const { tournamentId, teamId, amount } = data;

      // Validate user can bid for this team
      if (socket.user.role !== 'admin' && 
          socket.user.role !== 'auctioneer' &&
          (socket.user.role !== 'team_owner' || 
           socket.user.assignedTeam?.toString() !== teamId)) {
        socket.emit('error', { message: 'Not authorized to bid for this team' });
        return;
      }

      // Emit bid request to auctioneer for processing
      io.to(`auction:${tournamentId}`).emit('auction:bid_received', {
        teamId,
        amount,
        userId: socket.user._id,
        userName: socket.user.name,
        timestamp: new Date()
      });
    });

    // Join match room for live scoring
    socket.on('join:match', (matchId) => {
      socket.join(`match:${matchId}`);
      console.log(`${socket.id} joined match:${matchId}`);
      
      socket.emit('match:joined', {
        matchId,
        message: 'Joined match room'
      });
    });

    // Leave match room
    socket.on('leave:match', (matchId) => {
      socket.leave(`match:${matchId}`);
      console.log(`${socket.id} left match:${matchId}`);
    });

    // Request live score update
    socket.on('match:request_score', (matchId) => {
      // This would typically fetch from database and emit
      // For now, it's a placeholder - actual data is sent from controllers
      socket.emit('match:score_requested', { matchId });
    });

    // Chat/Commentary (optional feature)
    socket.on('chat:message', (data) => {
      if (!socket.user) {
        socket.emit('error', { message: 'Authentication required for chat' });
        return;
      }

      const { room, message } = data;
      
      io.to(room).emit('chat:new_message', {
        user: {
          id: socket.user._id,
          name: socket.user.name,
          role: socket.user.role
        },
        message,
        timestamp: new Date()
      });
    });

    // Typing indicator
    socket.on('chat:typing', (data) => {
      if (!socket.user) return;
      
      const { room } = data;
      socket.to(room).emit('chat:user_typing', {
        userId: socket.user._id,
        userName: socket.user.name
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`Client disconnected: ${socket.id} - ${reason}`);
    });

    // Error handling
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  // Utility function to broadcast to specific rooms
  io.broadcastToTournament = (tournamentId, event, data) => {
    io.to(`tournament:${tournamentId}`).emit(event, data);
  };

  io.broadcastToAuction = (tournamentId, event, data) => {
    io.to(`auction:${tournamentId}`).emit(event, data);
  };

  io.broadcastToMatch = (matchId, event, data) => {
    io.to(`match:${matchId}`).emit(event, data);
  };

  console.log('Socket.io handlers initialized');
};

module.exports = setupSocketHandlers;