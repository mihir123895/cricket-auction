import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/updateprofile', data),
  updatePassword: (data) => api.put('/auth/updatepassword', data),
  logout: () => api.post('/auth/logout')
};

// Tournament API
export const tournamentAPI = {
  getAll: (params) => api.get('/tournaments', { params }),
  getById: (id) => api.get(`/tournaments/${id}`),
  create: (data) => api.post('/tournaments', data),
  update: (id, data) => api.put(`/tournaments/${id}`, data),
  delete: (id) => api.delete(`/tournaments/${id}`),
  updateStatus: (id, status) => api.put(`/tournaments/${id}/status`, { status }),
  lockStage: (id, stage, locked) => api.put(`/tournaments/${id}/lock/${stage}`, { locked }),
  uploadBanner: (id, formData) => api.post(`/tournaments/${id}/banner`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getStandings: (id) => api.get(`/tournaments/${id}/standings`),
  getStats: (id) => api.get(`/tournaments/${id}/stats`),
  getAwards: (id) => api.get(`/tournaments/${id}/awards`)
};

// Team API
export const teamAPI = {
  getByTournament: (tournamentId) => api.get(`/teams/tournament/${tournamentId}`),
  getById: (id) => api.get(`/teams/${id}`),
  getSquad: (id) => api.get(`/teams/${id}/squad`),
  create: (data) => api.post('/teams', data),
  update: (id, data) => api.put(`/teams/${id}`, data),
  delete: (id) => api.delete(`/teams/${id}`),
  uploadLogo: (id, formData) => api.post(`/teams/${id}/logo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  setCaptain: (id, captainId, viceCaptainId) => 
    api.put(`/teams/${id}/captain`, { captainId, viceCaptainId })
};

// Player API
export const playerAPI = {
  getByTournament: (tournamentId, params) => 
    api.get(`/players/tournament/${tournamentId}`, { params }),
  getById: (id) => api.get(`/players/${id}`),
  getStats: (id) => api.get(`/players/${id}/stats`),
  create: (data) => api.post('/players', data),
  update: (id, data) => api.put(`/players/${id}`, data),
  delete: (id) => api.delete(`/players/${id}`),
  bulkUpload: (tournamentId, formData) => 
    api.post(`/players/bulk-upload/${tournamentId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  uploadPhoto: (id, formData) => api.post(`/players/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateStatus: (id, status, teamId, soldPrice) => 
    api.put(`/players/${id}/status`, { status, teamId, soldPrice })
};

// Auction API
export const auctionAPI = {
  get: (tournamentId) => api.get(`/auctions/tournament/${tournamentId}`),
  getOverlay: (tournamentId) => api.get(`/auctions/overlay/${tournamentId}`),
  getStatus: (tournamentId) => api.get(`/auctions/tournament/${tournamentId}/status`),
  getResults: (tournamentId) => api.get(`/auctions/tournament/${tournamentId}/results`),
  initialize: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/initialize`),
  start: (tournamentId) => api.put(`/auctions/tournament/${tournamentId}/start`),
  pause: (tournamentId) => api.put(`/auctions/tournament/${tournamentId}/pause`),
  end: (tournamentId) => api.put(`/auctions/tournament/${tournamentId}/end`),
  nextPlayer: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/next-player`),
  placeBid: (tournamentId, teamId, amount) => 
    api.post(`/auctions/tournament/${tournamentId}/bid`, { teamId, amount }),
  placeAutomaticBid: (tournamentId, teamId) =>
    api.post(`/auctions/tournament/${tournamentId}/auto-bid`, { teamId }),
  sell: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/sell`),
  markUnsold: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/unsold`),
  skip: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/skip`),
  undo: (tournamentId) => api.post(`/auctions/tournament/${tournamentId}/undo`)
};

// Match API
export const matchAPI = {
  getByTournament: (tournamentId, params) => 
    api.get(`/matches/tournament/${tournamentId}`, { params }),
  getById: (id) => api.get(`/matches/${id}`),
  getScorecard: (id) => api.get(`/matches/${id}/scorecard`),
  getLive: (id) => api.get(`/matches/${id}/live`),
  create: (data) => api.post('/matches', data),
  update: (id, data) => api.put(`/matches/${id}`, data),
  delete: (id) => api.delete(`/matches/${id}`),
  conductToss: (id, winnerId, decision) => 
    api.post(`/matches/${id}/toss`, { winnerId, decision }),
  setPlayingXI: (id, team1XI, team2XI) => 
    api.put(`/matches/${id}/playing-xi`, { team1XI, team2XI }),
  start: (id) => api.post(`/matches/${id}/start`),
  setResult: (id, data) => api.put(`/matches/${id}/result`, data),
  setMOM: (id, playerId, reason) => 
    api.put(`/matches/${id}/mom`, { playerId, reason }),
  abandon: (id, reason) => api.put(`/matches/${id}/abandon`, { reason })
};

// Scoring API
export const scoringAPI = {
  setupInnings: (matchId, data) => api.post(`/scoring/${matchId}/setup-innings`, data),
  recordBall: (matchId, data) => api.post(`/scoring/${matchId}/ball`, data),
  recordWicket: (matchId, data) => api.post(`/scoring/${matchId}/wicket`, data),
  newBatsman: (matchId, playerId, isOnStrike) => 
    api.post(`/scoring/${matchId}/new-batsman`, { playerId, isOnStrike }),
  changeBowler: (matchId, playerId) => 
    api.post(`/scoring/${matchId}/change-bowler`, { playerId }),
  setBestBatsman: (matchId, playerId) =>
    api.post(`/scoring/${matchId}/best-batsman`, { playerId }),
  clearBestBatsman: (matchId) =>
    api.delete(`/scoring/${matchId}/best-batsman`),
  setStrike: (matchId, strikerId, nonStrikerId) =>
    api.post(`/scoring/${matchId}/set-strike`, { strikerId, nonStrikerId }),
  endOver: (matchId) => api.post(`/scoring/${matchId}/end-over`),
  endInnings: (matchId) => api.post(`/scoring/${matchId}/end-innings`),
  undo: (matchId) => api.post(`/scoring/${matchId}/undo`),
  retire: (matchId, playerId, retireType) => 
    api.post(`/scoring/${matchId}/retire`, { playerId, retireType })
};

// Stats API
export const statsAPI = {
  getOverview: (tournamentId) => api.get(`/stats/tournament/${tournamentId}/overview`),
  getBatting: (tournamentId, params) => 
    api.get(`/stats/tournament/${tournamentId}/batting`, { params }),
  getBowling: (tournamentId, params) => 
    api.get(`/stats/tournament/${tournamentId}/bowling`, { params }),
  getFielding: (tournamentId) => api.get(`/stats/tournament/${tournamentId}/fielding`),
  getTeamStats: (tournamentId, teamId) => 
    api.get(`/stats/tournament/${tournamentId}/team/${teamId}`),
  getPlayerCareer: (playerId) => api.get(`/stats/player/${playerId}/career`),
  getPlayerHistory: (playerId) => api.get(`/stats/player/${playerId}/match-history`),
  getLeaderboard: (tournamentId, type, limit) => 
    api.get(`/stats/tournament/${tournamentId}/leaderboard/${type}`, { params: { limit } })
};

// User API (Admin)
export const userAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  updateRole: (id, role) => api.put(`/users/${id}/role`, { role }),
  toggleStatus: (id) => api.put(`/users/${id}/status`),
  assignTeam: (id, teamId) => api.put(`/users/${id}/assign-team`, { teamId }),
  assignTournament: (id, tournamentId, action) => 
    api.put(`/users/${id}/assign-tournament`, { tournamentId, action })
};

// Report API
export const reportAPI = {
  // Players report - all registered players with details
  getPlayersReport: (tournamentId) => 
    api.get(`/reports/players/${tournamentId}`, { responseType: 'blob' }),
  
  // Team squad report
  getTeamSquadReport: (teamId) => 
    api.get(`/reports/team/${teamId}/squad`, { responseType: 'blob' }),
  
  // All teams squads report
  getAllSquadsReport: (tournamentId) => 
    api.get(`/reports/tournament/${tournamentId}/all-squads`, { responseType: 'blob' }),
  
  // Auction reports
  getAuctionReport: (tournamentId) => 
    api.get(`/reports/auction/${tournamentId}`, { responseType: 'blob' }),
  getTeamAuctionReport: (tournamentId, teamId) => 
    api.get(`/reports/auction/${tournamentId}/team-wise`, { 
      params: { teamId },
      responseType: 'blob'
    }),
  
  // Match scorecard
  getMatchScorecard: (matchId) => 
    api.get(`/reports/match/${matchId}/scorecard`, { responseType: 'blob' }),
  
  // Tournament reports
  getStandings: (tournamentId) => 
    api.get(`/reports/tournament/${tournamentId}/standings`, { responseType: 'blob' }),
  getStatsReport: (tournamentId) => 
    api.get(`/reports/tournament/${tournamentId}/stats`, { responseType: 'blob' }),
  getAwardsReport: (tournamentId) => 
    api.get(`/reports/tournament/${tournamentId}/awards`, { responseType: 'blob' })
};

export default api;
