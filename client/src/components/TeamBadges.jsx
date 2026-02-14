import React from 'react';

const TeamBadges = ({ teams, activeTeamId, showOnlyActive = false }) => {
  const filteredTeams = showOnlyActive 
    ? teams.filter(t => t._id === activeTeamId)
    : teams;

  if (filteredTeams.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-3 items-center justify-center">
      {filteredTeams.map((team) => {
        const isActive = activeTeamId && team._id === activeTeamId;
        
        return (
          <div
            key={team._id}
            className={`
              relative flex items-center justify-center
              w-20 h-20 rounded-full
              transition-all duration-300 transform
              ${isActive 
                ? 'ring-4 ring-yellow-400 scale-110 shadow-lg shadow-yellow-400' 
                : 'ring-2 ring-gray-400 opacity-60 hover:opacity-80'
              }
              bg-gradient-to-br from-gray-800 to-gray-900
              cursor-pointer
            `}
            title={team.name}
          >
            {/* Team Logo */}
            {team.logo ? (
              <img 
                src={team.logo} 
                alt={team.name}
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">{team.shortName}</span>
              </div>
            )}

            {/* Active Indicator - Pulsing Crown */}
            {isActive && (
              <div className="absolute -top-2 right-0 w-7 h-7 bg-yellow-400 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <span className="text-xs">👑</span>
              </div>
            )}

            {/* Team Name Tooltip */}
            <div className={`
              absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2
              px-3 py-1 rounded text-xs font-bold whitespace-nowrap
              opacity-0 group-hover:opacity-100 transition-opacity
              ${isActive 
                ? 'bg-yellow-400 text-gray-900' 
                : 'bg-gray-700 text-white'
              }
            `}>
              {team.shortName}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TeamBadges;
