import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    // Extract base URL from API URL (e.g., http://localhost:5000 from http://localhost:5000/api)
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const baseUrl = apiUrl.replace(/\/api.*$/, '');
    
    // Connect socket immediately (works for both authenticated and public overlay pages)
    const socketInstance = io(baseUrl || 'http://localhost:5000', {
      auth: token ? { token } : {}, // Send token if available, otherwise empty
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance.id);
      setConnected(true);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
    });

    socketInstance.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.close();
    };
  }, []);

  // Tournament room functions
  const joinTournament = (tournamentId) => {
    if (socket) {
      socket.emit('join:tournament', tournamentId);
    }
  };

  const leaveTournament = (tournamentId) => {
    if (socket) {
      socket.emit('leave:tournament', tournamentId);
    }
  };

  // Auction room functions
  const joinAuction = (tournamentId) => {
    if (socket) {
      socket.emit('join:auction', tournamentId);
    }
  };

  const leaveAuction = (tournamentId) => {
    if (socket) {
      socket.emit('leave:auction', tournamentId);
    }
  };

  const sendBidRequest = (tournamentId, teamId, amount) => {
    if (socket) {
      socket.emit('auction:bid_request', { tournamentId, teamId, amount });
    }
  };

  // Match room functions
  const joinMatch = (matchId) => {
    if (socket) {
      socket.emit('join:match', matchId);
    }
  };

  const leaveMatch = (matchId) => {
    if (socket) {
      socket.emit('leave:match', matchId);
    }
  };

  const requestScore = (matchId) => {
    if (socket) {
      socket.emit('match:request_score', matchId);
    }
  };

  // Generic event listeners
  const on = (event, callback) => {
    if (socket) {
      socket.on(event, callback);
      console.log(`[Socket] Registered listener for: ${event}`);
    }
  };

  const off = (event, callback) => {
    if (socket) {
      socket.off(event, callback);
      console.log(`[Socket] Removed listener for: ${event}`);
    }
  };

  const value = {
    socket,
    connected,
    joinTournament,
    leaveTournament,
    joinAuction,
    leaveAuction,
    sendBidRequest,
    joinMatch,
    leaveMatch,
    requestScore,
    on,
    off
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketContext;
