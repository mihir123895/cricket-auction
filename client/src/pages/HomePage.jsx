import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tournamentAPI, matchAPI } from '../services/api';
import { 
  Trophy, 
  Calendar, 
  Users, 
  TrendingUp, 
  Play,
  ArrowRight,
  Zap
} from 'lucide-react';

const HomePage = () => {
  const [tournaments, setTournaments] = useState([]);
  const [liveMatches, setLiveMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tournamentRes] = await Promise.all([
          tournamentAPI.getAll({ limit: 6 })
        ]);
        setTournaments(tournamentRes.data.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getStatusBadge = (status) => {
    const badges = {
      setup: 'badge-gray',
      auction_live: 'badge-warning',
      matches_live: 'badge-success',
      completed: 'badge-primary'
    };
    return badges[status] || 'badge-gray';
  };

  const getStatusText = (status) => {
    const texts = {
      setup: 'Setup',
      auction_live: 'Auction Live',
      matches_live: 'Live',
      completed: 'Completed'
    };
    return texts[status] || status;
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Cricket Tournament
              <span className="block text-primary-300">Management System</span>
            </h1>
            <p className="text-xl text-primary-200 max-w-2xl mx-auto mb-8">
              Manage player auctions, live scoring, team statistics, and tournament awards - all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/tournaments" className="btn bg-white text-primary-900 hover:bg-gray-100 px-8 py-3 text-lg">
                View Tournaments
                <ArrowRight className="w-5 h-5 ml-2 inline" />
              </Link>
              <Link to="/register" className="btn border-2 border-white text-white hover:bg-white/10 px-8 py-3 text-lg">
                Get Started
              </Link>
            </div>
          </div>
        </div>
        
        {/* Wave decoration */}
        <svg className="text-gray-50" viewBox="0 0 1440 100" fill="currentColor">
          <path d="M0,64L48,58.7C96,53,192,43,288,48C384,53,480,75,576,80C672,85,768,75,864,64C960,53,1056,43,1152,42.7C1248,43,1344,53,1392,58.7L1440,64L1440,100L1392,100C1344,100,1248,100,1152,100C1056,100,960,100,864,100C768,100,672,100,576,100C480,100,384,100,288,100C192,100,96,100,48,100L0,100Z"></path>
        </svg>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Everything You Need</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-7 h-7 text-amber-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Live Auction</h3>
              <p className="text-gray-600 text-sm">Real-time player auctions with live bidding and team purse tracking</p>
            </div>
            
            <div className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Play className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Live Scoring</h3>
              <p className="text-gray-600 text-sm">Ball-by-ball scoring with real-time updates and commentary</p>
            </div>
            
            <div className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Statistics</h3>
              <p className="text-gray-600 text-sm">Comprehensive player and team statistics with leaderboards</p>
            </div>
            
            <div className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Awards</h3>
              <p className="text-gray-600 text-sm">Auto-calculated Orange Cap, Purple Cap, MVP and more</p>
            </div>
          </div>
        </div>
      </section>

      {/* Tournaments Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold">Recent Tournaments</h2>
            <Link to="/tournaments" className="text-primary-600 hover:text-primary-700 font-medium flex items-center">
              View All
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-40 bg-gray-200" />
                  <div className="p-4">
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : tournaments.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tournaments.map((tournament) => (
                <Link 
                  key={tournament._id} 
                  to={`/tournaments/${tournament._id}`}
                  className="card hover:shadow-lg transition-shadow group"
                >
                  <div className="h-40 bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                    {tournament.banner ? (
                      <img 
                        src={tournament.banner} 
                        alt={tournament.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Trophy className="w-16 h-16 text-white/50" />
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg group-hover:text-primary-600 transition-colors">
                          {tournament.name}
                        </h3>
                        <p className="text-sm text-gray-500">{tournament.season}</p>
                      </div>
                      <span className={`badge ${getStatusBadge(tournament.status)}`}>
                        {getStatusText(tournament.status)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 mt-4 text-sm text-gray-600">
                      <span className="flex items-center">
                        <Users className="w-4 h-4 mr-1" />
                        {tournament.teams?.length || 0} Teams
                      </span>
                      <span className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(tournament.startDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No tournaments yet</h3>
              <p className="text-gray-500">Check back later for upcoming tournaments</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Organize Your Tournament?</h2>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
            Create and manage your cricket tournament with our comprehensive management system.
          </p>
          <Link 
            to="/register" 
            className="btn bg-primary-600 text-white hover:bg-primary-700 px-8 py-3 text-lg inline-flex items-center"
          >
            Get Started Now
            <ArrowRight className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
