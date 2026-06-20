export interface User {
  id: string;
  username: string;
  color: string;
  score: number;
  created_at: number;
  last_seen: number;
  tile_count?: number;
}

export interface Tile {
  id: number;
  owner_id: string | null;
  claimed_at: number | null;
  locked_until: number | null;
  username: string | null;
  color: string | null;
}

export interface LeaderboardUser {
  id: string;
  username: string;
  color: string;
  score: number;
  tile_count: number;
}

export interface BoardStats {
  total: number;
  claimed: number;
  unclaimed: number;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface TileClaimRejected {
  tileId: number;
  reason: string;
  retryAfterMs: number;
}
