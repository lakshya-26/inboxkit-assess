import React from 'react';
import { useAppStore } from '../../store/useAppStore';

const Header: React.FC = () => {
  const { onlineCount, connectionStatus, stats, currentUser } = useAppStore();

  const isLive = connectionStatus === 'connected';
  const claimedPct =
    stats && stats.total > 0 ? Math.round((stats.claimed / stats.total) * 100) : 0;

  return (
    <header
      className="shrink-0 border-b bg-white"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* Main header row */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-lg text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--orange), var(--gold))', boxShadow: '0 3px 10px rgba(255,107,0,0.4)' }}
          >
            G
          </div>
          <div className="leading-none">
            <div className="font-black text-xl tracking-tight brand-text uppercase">
              GridWars
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Claim your territory
            </div>
          </div>
        </div>

        {/* Progress bar — hidden on mobile */}
        {stats && (
          <div className="hidden md:flex flex-col gap-1.5 flex-1 max-w-xs mx-6">
            <div className="flex justify-between text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <span>Board progress</span>
              <span style={{ color: 'var(--orange)' }}>{stats.claimed} / {stats.total}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${claimedPct}%`,
                  background: 'linear-gradient(90deg, var(--orange), var(--gold))',
                }}
              />
            </div>
          </div>
        )}

        {/* Right pills */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Live dot */}
          <div className={`pill ${isLive ? 'pill-live' : ''}`}>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: isLive ? '#22c55e' : connectionStatus === 'connecting' ? '#f59e0b' : '#ef4444',
                boxShadow: isLive ? '0 0 0 3px rgba(34,197,94,0.25)' : undefined,
              }}
            />
            <span className="hidden sm:inline">
              {isLive ? 'Live' : connectionStatus === 'connecting' ? 'Connecting' : 'Offline'}
            </span>
          </div>

          {/* Online count */}
          <div className="pill">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>{onlineCount} online</span>
          </div>

          {/* User avatar */}
          {currentUser && (
            <div className="flex items-center gap-2 pl-1">
              <div
              className="w-7 h-7 rounded-full shrink-0"
              style={{ backgroundColor: currentUser.color }}
              />
              <span className="hidden lg:block text-sm font-semibold truncate max-w-[100px]" style={{ color: 'var(--text)' }}>
                {currentUser.username}
              </span>
              {currentUser.tile_count !== undefined && (
                <span
                  className="hidden sm:inline text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--cream)', border: '1.5px solid var(--border)', color: 'var(--text-muted)' }}
                >
                  {currentUser.tile_count} tiles
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile progress bar */}
      {stats && (
        <div className="md:hidden px-4 pb-2.5">
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${claimedPct}%`,
                background: 'linear-gradient(90deg, var(--orange), var(--gold))',
              }}
            />
          </div>
          <div className="flex justify-between mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>{stats.claimed} claimed</span>
            <span>{claimedPct}%</span>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
