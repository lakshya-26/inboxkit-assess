import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppStore } from '../store/useAppStore';
import type { Tile, LeaderboardUser } from '../types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

let socket: Socket | null = null;
// Guards against double-registration (e.g. accidental double-mount)
let listenersActive = false;

export const useSocket = () => {
  const {
    currentUser,
    setConnectionStatus,
    updateTile,
    setLeaderboard,
    setOnlineCount,
    setRejectedTileId,
    setClaimedTileId,
    setCooldownUntil,
    addToast,
    incrementMyTileCount,
  } = useAppStore();

  const userRef = useRef(currentUser);
  userRef.current = currentUser;

  useEffect(() => {
    if (!currentUser) return;

    if (!socket) {
      socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
      });
    }
    setConnectionStatus('connecting');

    // Bail out if listeners are already registered — prevents double-toast
    // in any scenario where the effect runs more than once for the same user
    if (listenersActive) return;
    listenersActive = true;

    const onConnect = () => {
      setConnectionStatus('connected');
      socket!.emit('user:join', { userId: currentUser.id });
    };

    const onDisconnect = () => setConnectionStatus('disconnected');
    const onConnectError = () => setConnectionStatus('disconnected');

    const onTileClaimed = ({ tile }: { tile: Tile }) => {
      updateTile(tile);

      const isMe = tile.owner_id === userRef.current?.id;
      if (isMe) {
        setClaimedTileId(tile.id);
        // Bump count immediately — no wait for leaderboard:updated
        incrementMyTileCount();
        addToast(`Tile #${tile.id} claimed!`, 'success');
        if (tile.locked_until) {
          setCooldownUntil(tile.locked_until);
          setTimeout(() => setCooldownUntil(null), tile.locked_until - Date.now());
        }
      } else {
        addToast(`${tile.username} grabbed a tile!`, 'info');
      }

      // Optimistically update board stats
      const { stats: currentStats } = useAppStore.getState();
      if (currentStats) {
        useAppStore.setState({
          stats: {
            ...currentStats,
            claimed: currentStats.claimed + 1,
            unclaimed: currentStats.unclaimed - 1,
          },
        });
      }
    };

    const onClaimRejected = ({
      tileId,
      reason,
      retryAfterMs,
    }: {
      tileId: number;
      reason: string;
      retryAfterMs: number;
    }) => {
      setRejectedTileId(tileId);
      if (reason === 'USER_COOLDOWN') {
        setCooldownUntil(Date.now() + retryAfterMs);
        setTimeout(() => setCooldownUntil(null), retryAfterMs);
        addToast(`Wait ${(retryAfterMs / 1000).toFixed(1)}s before claiming`, 'error');
      } else if (reason === 'ALREADY_CLAIMED' || reason === 'RACE_CONDITION') {
        addToast('Someone else got there first!', 'error');
      }
    };

    const onLeaderboardUpdated = ({ users }: { users: LeaderboardUser[] }) => {
      setLeaderboard(users);
    };

    const onOnlineCount = ({ count }: { count: number }) => setOnlineCount(count);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('tile:claimed', onTileClaimed);
    socket.on('tile:claim_rejected', onClaimRejected);
    socket.on('leaderboard:updated', onLeaderboardUpdated);
    socket.on('users:online_count', onOnlineCount);

    if (socket.connected) {
      setConnectionStatus('connected');
      socket.emit('user:join', { userId: currentUser.id });
    }

    return () => {
      listenersActive = false;
      socket?.off('connect', onConnect);
      socket?.off('disconnect', onDisconnect);
      socket?.off('connect_error', onConnectError);
      socket?.off('tile:claimed', onTileClaimed);
      socket?.off('tile:claim_rejected', onClaimRejected);
      socket?.off('leaderboard:updated', onLeaderboardUpdated);
      socket?.off('users:online_count', onOnlineCount);
    };
  }, [currentUser?.id]);

  const emitClaim = (tileId: number) => {
    if (!socket || !currentUser) return;
    socket.emit('tile:claim', { tileId, userId: currentUser.id });
  };

  return { emitClaim, socket };
};
