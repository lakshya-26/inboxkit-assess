import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from './store/useAppStore';
import {
  registerUser,
  fetchUser,
  fetchAllTiles,
  fetchLeaderboard,
  fetchBoardStats,
} from './services/api';
import { useSocket } from './hooks/useSocket';
import Header from './components/Header/Header';
import Grid from './components/Grid/Grid';
import Leaderboard from './components/Leaderboard/Leaderboard';
import UserPanel from './components/UserPanel/UserPanel';
import ToastContainer from './components/Toast/Toast';
import OnboardModal from './components/OnboardModal/OnboardModal';

const LEADERBOARD_POLL_MS = 8_000;

const App: React.FC = () => {
  const {
    currentUser,
    loadStoredUser,
    setCurrentUser,
    setIsNewUser,
    setTiles,
    setLeaderboard,
    setStats,
  } = useAppStore();

  const [pendingUser, setPendingUser] = useState<{ id: string; color: string } | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useSocket();

  // Bootstrap: check localStorage
  useEffect(() => {
    const stored = loadStoredUser();
    if (!stored) { setBootstrapping(false); return; }

    if (!stored.username) {
      setPendingUser({ id: stored.id, color: stored.color });
      setBootstrapping(false);
      return;
    }

    (async () => {
      const serverUser = await fetchUser(stored.id);
      if (serverUser) {
        setCurrentUser(serverUser);
      } else {
        setPendingUser({ id: stored.id, color: stored.color });
      }
      setBootstrapping(false);
    })();
  }, []);

  // Load board once user is known
  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      const [tiles, lb, stats] = await Promise.all([
        fetchAllTiles(),
        fetchLeaderboard(),
        fetchBoardStats(),
      ]);
      setTiles(tiles);
      setLeaderboard(lb);
      setStats(stats);
    })();
  }, [currentUser?.id]);

  // Periodic leaderboard + stats refresh
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!currentUser) return;
    pollTimer.current = setInterval(async () => {
      const [lb, stats] = await Promise.all([fetchLeaderboard(), fetchBoardStats()]);
      setLeaderboard(lb);
      setStats(stats);
    }, LEADERBOARD_POLL_MS);
    return () => { if (pollTimer.current) clearInterval(pollTimer.current); };
  }, [currentUser?.id]);

  const handleOnboardSubmit = async (username: string, color: string) => {
    if (!pendingUser) return;
    try {
      const user = await registerUser({ id: pendingUser.id, username, color });
      setCurrentUser(user);
      setIsNewUser(true);
      setPendingUser(null);
    } catch (err: any) {
      if (err?.response?.data?.error?.includes('Username already taken')) {
        throw new Error('Username already taken, try another');
      }
      throw err;
    }
  };

  if (bootstrapping) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: 'var(--cream)' }}>
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-2xl animate-pulse"
            style={{ background: 'linear-gradient(135deg, var(--orange), var(--gold))' }}
          />
          <div className="font-black text-lg brand-text uppercase">GridWars</div>
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden" style={{ background: 'var(--cream)' }}>
      {/* Onboard modal */}
      {!currentUser && pendingUser && (
        <OnboardModal
          defaultId={pendingUser.id}
          defaultColor={pendingUser.color}
          onSubmit={handleOnboardSubmit}
        />
      )}

      <Header />

      {/* Body */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Grid — full width on mobile, flex-1 on desktop */}
        <main className="flex-1 overflow-hidden flex flex-col min-w-0">
          {currentUser ? (
            <Grid />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
              <div
                className="text-center p-8 rounded-2xl max-w-sm w-full"
                style={{ background: 'white', border: '1.5px dashed var(--border)' }}
              >
                <div className="text-3xl mb-3">🎮</div>
                <div className="font-black text-lg mb-2" style={{ color: 'var(--text)' }}>
                  Enter your name to play
                </div>
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Claim tiles, build your territory
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ── Desktop sidebar ── */}
        <aside
          className="hidden md:flex flex-col overflow-hidden shrink-0"
          style={{
            width: 256,
            borderLeft: '1.5px solid var(--border)',
            background: 'white',
          }}
        >
          <Leaderboard />
          <UserPanel />
        </aside>

        {/* ── Mobile: floating sidebar toggle button ── */}
        {currentUser && (
          <button
            className="md:hidden fixed bottom-5 right-5 z-40 w-12 h-12 rounded-2xl flex items-center justify-center font-black text-white shadow-lg"
            style={{
              background: 'linear-gradient(135deg, var(--orange), var(--gold))',
              boxShadow: '0 4px 16px rgba(255,107,0,0.4)',
            }}
            onClick={() => setSidebarOpen(true)}
            title="Leaderboard & Profile"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <polyline points="18 20 18 10" />
              <polyline points="12 20 12 4" />
              <polyline points="6 20 6 14" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Mobile bottom sheet ── */}
      {sidebarOpen && (
        <>
          {/* Overlay */}
          <div
            className="md:hidden fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)' }}
            onClick={() => setSidebarOpen(false)}
          />
          {/* Sheet */}
          <div
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl overflow-hidden flex flex-col"
            style={{
              background: 'white',
              border: '1.5px solid var(--border)',
              borderBottom: 'none',
              maxHeight: '80vh',
              animation: 'slideUp 0.25s ease',
            }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 rounded-full" style={{ background: 'var(--border-strong)' }} />
            </div>
            {/* Close */}
            <div className="flex justify-between items-center px-5 pb-2 shrink-0">
              <span className="font-black text-sm uppercase tracking-wide" style={{ color: 'var(--text)' }}>
                Stats & Profile
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold"
                style={{ background: 'var(--cream)', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>
            <div className="overflow-auto flex-1">
              <Leaderboard />
              <UserPanel />
            </div>
          </div>
        </>
      )}

      <ToastContainer />
    </div>
  );
};

export default App;
