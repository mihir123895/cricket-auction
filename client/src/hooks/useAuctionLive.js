import { useEffect, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { auctionAPI } from '../services/api';

export function useAuctionLive(tournamentId, isPublicOverlay = false) {
  const { socket, joinAuction, leaveAuction, on, off, connected } = useSocket();
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastEvent, setLastEvent] = useState(null);
  const pollIntervalRef = useRef(null);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        if (!tournamentId) {
          console.warn('[useAuctionLive] No tournamentId provided!');
          setLoading(false);
          return;
        }

        console.log(`[useAuctionLive] Fetching tournamentId: "${tournamentId}", isPublic: ${isPublicOverlay}`);
        
        let res;
        if (isPublicOverlay) {
          res = await auctionAPI.getOverlay(tournamentId);
        } else {
          res = await auctionAPI.get(tournamentId);
        }
        
        const data = res.data?.data || res.data;
        console.log('[Auction Fetched Successfully]', data);
        setAuction(data);
      } catch (e) {
        console.error('[useAuctionLive] Error:', e.message);
        setAuction(null);
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchInitial();
    joinAuction(tournamentId);

    // All socket events trigger full refetch for real-time sync
    const events = [
      'auction:next_player',
      'auction:bid',
      'auction:sold',
      'auction:unsold',
      'auction:skipped',
      'auction:undo',
      'auction:started',
      'auction:ended'
    ];

    // Create event handlers that track the event type
    if (socket) {
      const createEventHandler = (eventType) => {
        return (data) => {
          console.log('[Socket Event Received]', eventType, data);
          setLastEvent(eventType);
          
          // For sold/unsold events, wait 5 seconds for animation + fullscreen overlay to complete
          // Animation: 800ms bounce + 3.5s fullscreen = 4.3s total, so 5s is safe
          const isAnimationEvent = eventType === 'sold' || eventType === 'unsold';
          const delay = isAnimationEvent ? 5000 : 50; // 5 seconds for sold/unsold, 50ms for others
          
          setTimeout(() => {
            console.log('[useAuctionLive] Fetching next player after event:', eventType);
            fetchInitial();
          }, delay);
          
          // Clear the animation status after animation completes (5000ms delay + 100ms buffer)
          setTimeout(() => {
            console.log('[useAuctionLive] Clearing animation status for:', eventType);
            setLastEvent(null);
          }, isAnimationEvent ? 5100 : 150);
        };
      };

      events.forEach(event => {
        const eventType = event.split(':')[1]; // Extract 'sold' from 'auction:sold'
        const handler = createEventHandler(eventType);
        on(event, handler);
        console.log(`[useAuctionLive] Listening to: ${event}`);
      });
    }

    // ALWAYS POLL: Ensures OBS overlay and current overlay stay in perfect sync
    // Every 6 seconds = 10 req/min = 600 req/hr (well under 100 req/15min rate limit)
    // Socket.io events provide real-time updates, polling ensures eventual consistency
    console.log('[useAuctionLive] Starting polling interval (6 seconds)');
    pollIntervalRef.current = setInterval(() => {
      console.log('[Polling] Fetching latest auction data to keep overlays synced...');
      fetchInitial();
    }, 6000); // Poll every 6 seconds

    return () => {
      leaveAuction(tournamentId);
      if (socket) {
        events.forEach(event => {
          off(event);
        });
      }
      // Clear polling interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [tournamentId, isPublicOverlay, socket]);

  return { auction, loading, lastEvent };
}
