import React, { useCallback } from 'react';
import type { Tile as TileType } from '../../types';

interface TileProps {
  tile: TileType;
  isOwned: boolean;
  isRejected: boolean;
  isClaimed: boolean;
  onClick: (id: number) => void;
}

const Tile: React.FC<TileProps> = ({ tile, isOwned, isRejected, isClaimed, onClick }) => {
  const handleClick = useCallback(() => onClick(tile.id), [tile.id, onClick]);

  let animClass = '';
  if (isClaimed) animClass = 'tile-pulse';
  else if (isRejected) animClass = 'tile-shake';

  const title = tile.username
    ? `${tile.username}'s tile`
    : `Tile #${tile.id} — unclaimed`;

  const bgStyle = tile.color
    ? { backgroundColor: tile.color, opacity: 0.9 }
    : undefined;

  return (
    <div
      className={`tile ${animClass} ${tile.owner_id ? 'tile-owned' : 'tile-free'} ${isOwned ? 'tile-mine' : ''}`}
      style={bgStyle}
      onClick={handleClick}
      title={title}
      aria-label={title}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    />
  );
};

export default React.memo(Tile);
