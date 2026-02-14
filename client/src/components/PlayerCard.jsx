import { Mail, MapPin, User } from 'lucide-react';

const PlayerCard = ({ 
  player, 
  variant = 'default', // 'default', 'compact', 'large', 'minimal'
  showLocation = true,
  showRole = true,
  className = '',
  onClick = null,
  selected = false,
  teamLogo = null,
  stats = null
}) => {
  if (!player) return null;

  const variants = {
    minimal: 'w-24 h-auto',
    compact: 'w-40 h-auto',
    default: 'w-56 h-auto',
    large: 'w-full h-auto'
  };

  const photoSizes = {
    minimal: 'w-20 h-20',
    compact: 'w-28 h-28',
    default: 'w-40 h-40',
    large: 'w-48 h-48'
  };

  const nameSizes = {
    minimal: 'text-sm font-bold',
    compact: 'text-lg font-bold',
    default: 'text-2xl font-black',
    large: 'text-4xl font-black'
  };

  return (
    <div
      onClick={onClick}
      className={`
        ${variants[variant]}
        rounded-lg overflow-hidden
        ${variant === 'large' ? 'bg-gradient-to-b from-gray-800 to-gray-900 p-6' : 'bg-gray-800 p-4'}
        border-2 ${selected ? 'border-blue-500 shadow-lg shadow-blue-500' : 'border-gray-700'}
        ${onClick ? 'cursor-pointer hover:shadow-lg hover:border-blue-400 transition-all' : ''}
        ${className}
      `}
    >
      {/* Team Logo Badge */}
      {teamLogo && (
        <div className="absolute top-2 right-2 z-10">
          <img src={teamLogo} alt="" className="w-8 h-8 rounded-full border-2 border-white" />
        </div>
      )}

      {/* Player Photo */}
      <div className={`relative mx-auto mb-3 ${photoSizes[variant]}`}>
        {player.photo ? (
          <img
            src={player.photo}
            alt={player.name}
            className={`${photoSizes[variant]} rounded-full object-cover border-4 border-gray-700 shadow-lg`}
          />
        ) : (
          <div
            className={`
              ${photoSizes[variant]}
              rounded-full bg-gradient-to-br from-blue-500 to-purple-600
              flex items-center justify-center text-white font-black
              border-4 border-gray-700 shadow-lg
              text-2xl
            `}
          >
            {player.name?.charAt(0)}
          </div>
        )}
      </div>

      {/* Player Name */}
      <h3 className={`${nameSizes[variant]} text-white text-center mb-2`}>
        {player.name}
      </h3>

      {/* Player Role */}
      {showRole && (
        <div className="flex justify-center gap-2 flex-wrap mb-2">
          <span className="badge badge-primary text-xs">{player.role}</span>
        </div>
      )}

      {/* Location */}
      {showLocation && player.location && (
        <div className="flex items-center justify-center gap-1 text-xs text-gray-400 mb-2">
          <MapPin className="w-3 h-3" />
          <span>{player.location}</span>
        </div>
      )}

      {/* Stats Section */}
      {stats && Object.keys(stats).length > 0 && (
        <div className="bg-gray-700/50 rounded-lg p-2 mt-3 space-y-1">
          {Object.entries(stats).map(([key, value]) => (
            <div
              key={key}
              className="flex justify-between text-xs text-gray-300"
            >
              <span className="capitalize">{key}:</span>
              <span className="font-bold text-white">{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Jersey Number (if available) */}
      {player.jerseyNumber && (
        <div className="absolute bottom-2 left-2 bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm">
          {player.jerseyNumber}
        </div>
      )}

      {/* Selected Badge */}
      {selected && (
        <div className="absolute top-2 left-2 bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">
          ✓ Selected
        </div>
      )}
    </div>
  );
};

export default PlayerCard;
