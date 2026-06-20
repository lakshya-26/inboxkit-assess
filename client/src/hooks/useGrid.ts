import { useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useSocket } from './useSocket';

const GRID_COLS = 40;

export const useGrid = () => {
  const { tiles, currentUser, cooldownUntil, rejectedTileId, claimedTileId } = useAppStore();
  const { emitClaim } = useSocket();

  const claimTile = useCallback(
    (tileId: number) => {
      if (!currentUser) return;

      // Optimistic cooldown check on the client
      if (cooldownUntil && Date.now() < cooldownUntil) return;

      emitClaim(tileId);
    },
    [currentUser, cooldownUntil, emitClaim]
  );

  const getTilePosition = (id: number) => ({
    row: Math.floor(id / GRID_COLS),
    col: id % GRID_COLS,
  });

  return {
    tiles,
    claimTile,
    getTilePosition,
    rejectedTileId,
    claimedTileId,
    cooldownUntil,
  };
};
