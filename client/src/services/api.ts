import axios from 'axios';
import type { Tile, User, LeaderboardUser, BoardStats } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ---- Users ----

export const registerUser = async (payload: {
  id: string;
  username: string;
  color: string;
}): Promise<User> => {
  const { data } = await api.post('/users', payload);
  return data.data.user;
};

export const fetchUser = async (id: string): Promise<User | null> => {
  try {
    const { data } = await api.get(`/users/${id}`);
    return data.data.user;
  } catch {
    return null;
  }
};

export const updateUser = async (
  id: string,
  fields: Partial<Pick<User, 'username' | 'color'>>
): Promise<User> => {
  const { data } = await api.patch(`/users/${id}`, fields);
  return data.data.user;
};

export const fetchLeaderboard = async (): Promise<LeaderboardUser[]> => {
  const { data } = await api.get('/users/leaderboard');
  return data.data.users;
};

// ---- Tiles ----

export const fetchAllTiles = async (): Promise<Tile[]> => {
  const { data } = await api.get('/tiles');
  return data.data.tiles;
};

export const claimTileHttp = async (
  tileId: number,
  userId: string
): Promise<{ tile: Tile } | { error: string; retryAfterMs?: number }> => {
  try {
    const { data } = await api.post(`/tiles/${tileId}/claim`, { userId });
    return { tile: data.data.tile };
  } catch (err: any) {
    const resp = err.response?.data;
    return { error: resp?.error || 'Claim failed', retryAfterMs: resp?.retryAfterMs };
  }
};

export const fetchBoardStats = async (): Promise<BoardStats> => {
  const { data } = await api.get('/tiles/stats');
  return data.data.stats;
};
