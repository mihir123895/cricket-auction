import { useState } from 'react';
import toast from 'react-hot-toast';

const TeamBiddingButtons = ({ teams, onAutoBid, isLoading = false, currentBidderId = null }) => {
  const [selectedTeam, setSelectedTeam] = useState(null);

  const handleTeamClick = async (teamId, teamName) => {
    if (isLoading) {
      toast.error('Bid in progress...');
      return;
    }

    try {
      setSelectedTeam(teamId);
      await onAutoBid(teamId);
      setSelectedTeam(null);
    } catch (error) {
      setSelectedTeam(null);
      console.error('Auto bid error:', error);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider">🏏 Auto Bid</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
        {teams.map((team) => {
          const isCurrentBidder = currentBidderId && currentBidderId.toString() === team._id.toString();
          const isSelected = selectedTeam === team._id;
          
          return (
            <button
              key={team._id}
              onClick={() => handleTeamClick(team._id, team.name)}
              disabled={isLoading}
              className={`
                relative p-3 rounded-lg font-semibold text-sm transition-all duration-200
                flex flex-col items-center gap-2 overflow-hidden
                ${
                  isCurrentBidder
                    ? 'ring-2 ring-yellow-400 bg-yellow-500/20'
                    : 'bg-gray-700 hover:bg-gray-600'
                }
                ${isSelected ? 'opacity-50 scale-95' : 'hover:scale-105'}
                ${isLoading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
                disabled:opacity-50
              `}
              title={`${team.name} - Click to auto bid`}
            >
              {/* Team Logo */}
              {team.logo && (
                <img
                  src={team.logo}
                  alt={team.shortName}
                  className="h-8 w-8 object-contain rounded"
                />
              )}
              
              {/* Team Short Name */}
              <span className="text-white font-bold text-xs">
                {team.shortName}
              </span>

              {/* Loading indicator */}
              {isSelected && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                </div>
              )}

              {/* Current bidder indicator */}
              {isCurrentBidder && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Info */}
      <p className="text-xs text-gray-400 mt-3">
        Click any team button to place automatic bid with smart increments
      </p>
    </div>
  );
};

export default TeamBiddingButtons;
