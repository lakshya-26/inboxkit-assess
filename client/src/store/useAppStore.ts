import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Tile, User, LeaderboardUser, ConnectionStatus, Toast, BoardStats } from '../types';
import { hashToColor } from '../utils/colorUtils';

const STORAGE_KEY = 'gridapp_user';

interface AppState {
  currentUser: User | null;
  isNewUser: boolean;
  tiles: Tile[];
  stats: BoardStats | null;
  leaderboard: LeaderboardUser[];
  onlineCount: number;
  connectionStatus: ConnectionStatus;
  toasts: Toast[];
  cooldownUntil: number | null;
  rejectedTileId: number | null;
  claimedTileId: number | null;
  zoom: number;

  setCurrentUser: (user: User) => void;
  setIsNewUser: (val: boolean) => void;
  loadStoredUser: () => { id: string; username: string; color: string } | null;
  setTiles: (tiles: Tile[]) => void;
  updateTile: (tile: Tile) => void;
  setStats: (stats: BoardStats) => void;
  setLeaderboard: (users: LeaderboardUser[]) => void;
  setOnlineCount: (count: number) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  addToast: (message: string, type: Toast['type']) => void;
  removeToast: (id: string) => void;
  setCooldownUntil: (until: number | null) => void;
  setRejectedTileId: (id: number | null) => void;
  setClaimedTileId: (id: number | null) => void;
  setZoom: (zoom: number) => void;
  incrementMyTileCount: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: null,
  isNewUser: false,
  tiles: [],
  stats: null,
  leaderboard: [],
  onlineCount: 0,
  connectionStatus: 'connecting',
  toasts: [],
  cooldownUntil: null,
  rejectedTileId: null,
  claimedTileId: null,
  zoom: 1,

  setCurrentUser: (user) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ id: user.id, username: user.username, color: user.color })
    );
    set({ currentUser: user });
  },

  setIsNewUser: (val) => set({ isNewUser: val }),

  loadStoredUser: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    const id = uuidv4();
    const color = hashToColor(id);
    return { id, username: '', color };
  },

  setTiles: (tiles) => set({ tiles }),

  updateTile: (tile) =>
    set((state) => ({
      tiles: state.tiles.map((t) => (t.id === tile.id ? tile : t)),
    })),

  setStats: (stats) => set({ stats }),

  /**
   * Atomically update leaderboard + currentUser in a single set() call.
   * This prevents the race condition of two consecutive set() calls.
   * For users not in top-10, tile_count is derived from the tiles array.
   */
  setLeaderboard: (users) =>
    set((state) => {
      let updatedUser = state.currentUser;

      if (state.currentUser) {
        const me = users.find((u) => u.id === state.currentUser!.id);
        if (me) {
          updatedUser = {
            ...state.currentUser,
            tile_count: me.tile_count,
            score: me.score,
          };
        }
        // If not in top-10, count directly from tiles array
        else {
          const myTileCount = state.tiles.filter(
            (t) => t.owner_id === state.currentUser!.id
          ).length;
          updatedUser = {
            ...state.currentUser,
            tile_count: myTileCount,
          };
        }
      }

      return { leaderboard: users, currentUser: updatedUser };
    }),

  setOnlineCount: (count) => set({ onlineCount: count }),

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  addToast: (message, type) => {
    const id = uuidv4();
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    setTimeout(() => get().removeToast(id), 3500);
  },

  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  setCooldownUntil: (until) => set({ cooldownUntil: until }),

  setRejectedTileId: (id) => {
    set({ rejectedTileId: id });
    if (id !== null) setTimeout(() => set({ rejectedTileId: null }), 700);
  },

  setClaimedTileId: (id) => {
    set({ claimedTileId: id });
    if (id !== null) setTimeout(() => set({ claimedTileId: null }), 600);
  },

  setZoom: (zoom) => set({ zoom: Math.min(3, Math.max(0.3, zoom)) }),

  /**
   * Immediately increments local tile count on successful claim,
   * before the leaderboard:updated event arrives — zero perceived lag.
   */
  incrementMyTileCount: () =>
    set((state) => {
      if (!state.currentUser) return {};
      return {
        currentUser: {
          ...state.currentUser,
          tile_count: (state.currentUser.tile_count ?? 0) + 1,
          score: (state.currentUser.score ?? 0) + 1,
        },
      };
    }),
}));
