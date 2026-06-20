import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { LeaderboardUser } from '../../types';

const Leaderboard: React.FC = () => {
  const { leaderboard, currentUser } = useAppStore();

  return (
    <div className="flex-1 overflow-auto p-4">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-3">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2.5">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
        <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text)' }}>
          Leaderboard
        </span>
      </div>

      {leaderboard.length === 0 ? (
        <div
          className="text-xs text-center py-6 rounded-xl"
          style={{ color: 'var(--text-muted)', background: 'var(--cream)', border: '1.5px dashed var(--border)' }}
        >
          No players yet — be the first!
        </div>
      ) : (
        <ol className="space-y-1.5">
          {leaderboard.map((user, index) => (
            <LeaderboardRow
              key={user.id}
              user={user}
              rank={index + 1}
              isMe={user.id === currentUser?.id}
            />
          ))}
        </ol>
      )}
    </div>
  );
};

const RANK_STYLES: Record<number, { bg: string; border: string; badge: string }> = {
  1: { bg: '#fffbeb', border: '#fde68a', badge: '🥇' },
  2: { bg: '#f8fafc', border: '#e2e8f0', badge: '🥈' },
  3: { bg: '#fff7ed', border: '#fed7aa', badge: '🥉' },
};

const LeaderboardRow: React.FC<{
  user: LeaderboardUser;
  rank: number;
  isMe: boolean;
}> = ({ user, rank, isMe }) => {
  const rankStyle = RANK_STYLES[rank];
  const maxTiles = 1600;
  const pct = Math.min(100, Math.round((user.tile_count / maxTiles) * 100));

  return (
    <li
      className="rounded-xl px-3 py-2.5 transition-all"
      style={{
        background: isMe
          ? 'linear-gradient(135deg, #fff7ed, #fffbeb)'
          : rankStyle?.bg ?? 'var(--cream)',
        border: `1.5px solid ${isMe ? 'var(--orange)' : rankStyle?.border ?? 'var(--border)'}`,
        boxShadow: isMe ? '0 2px 10px rgba(255,107,0,0.15)' : undefined,
      }}
    >
      <div className="flex items-center gap-2">
        {/* Rank badge */}
        <span className="text-sm w-6 text-center shrink-0 font-black" style={{ color: 'var(--text-muted)' }}>
          {rankStyle ? rankStyle.badge : `#${rank}`}
        </span>

        {/* Avatar */}
        <div
          className="w-5 h-5 rounded-full shrink-0 ring-1 ring-black/10"
          style={{ backgroundColor: user.color }}
        />

        {/* Name */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold truncate" style={{ color: 'var(--text)' }}>
              {user.username}
            </span>
            {isMe && (
              <span
                className="text-xs font-bold px-1.5 py-0.5 rounded-full shrink-0"
                style={{ background: 'var(--orange)', color: 'white', fontSize: 9 }}
              >
                YOU
              </span>
            )}
          </div>
          {/* Mini progress bar */}
          <div className="mt-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${user.color}, ${user.color}bb)`,
              }}
            />
          </div>
        </div>

        {/* Score */}
        <div className="text-right shrink-0">
          <div className="text-xs font-black" style={{ color: 'var(--text)' }}>{user.tile_count}</div>
          <div className="text-xs" style={{ color: 'var(--text-muted)', fontSize: 10 }}>tiles</div>
        </div>
      </div>
    </li>
  );
};

export default Leaderboard;
