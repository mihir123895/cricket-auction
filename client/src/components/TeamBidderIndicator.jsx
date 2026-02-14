import { useEffect, useState } from 'react';

const TeamBidderIndicator = ({ team, label = "Now Bidding", position = "top-left", showPrice = null }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, [team]);

  if (!team) return null;

  const positionClasses = {
    'top-left': 'top-24 left-4',
    'top-right': 'top-24 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'fixed-top-left': 'fixed top-24 left-4 z-50',
    'fixed-top-right': 'fixed top-24 right-4 z-50',
  };

  const positionClass = positionClasses[position] || positionClasses['top-left'];
  const badgeClass = position.includes('right') ? 'right' : '';

  return (
    <div className={positionClass}>
      <div className={`auction-team-badge ${badgeClass}`}>
        {team.logo && (
          <img 
            src={team.logo} 
            alt="" 
            className="w-12 h-12 rounded border border-white"
          />
        )}
        <div>
          <p className="text-xs text-gray-200 uppercase tracking-wider">{label}</p>
          <p className="font-bold text-lg">{team.name || team.shortName}</p>
          {showPrice && (
            <p className="text-xs text-green-300 font-semibold">Bid: {showPrice}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamBidderIndicator;
