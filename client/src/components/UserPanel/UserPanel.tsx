import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { COLOR_PALETTE } from '../../utils/colorUtils';
import { updateUser } from '../../services/api';

const UserPanel: React.FC = () => {
  const { currentUser, setCurrentUser, cooldownUntil } = useAppStore();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(currentUser?.username || '');
  const [saving, setSaving] = useState(false);

  if (!currentUser) return null;

  const cooldownRemaining = cooldownUntil ? Math.max(0, cooldownUntil - Date.now()) : 0;
  const onCooldown = cooldownRemaining > 0;

  const handleSave = async () => {
    if (!username.trim() || username.trim() === currentUser.username) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const updated = await updateUser(currentUser.id, { username: username.trim() });
      setCurrentUser(updated);
    } catch {
      setUsername(currentUser.username);
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  const handleColorSelect = async (color: string) => {
    try {
      const updated = await updateUser(currentUser.id, { color });
      setCurrentUser(updated);
    } catch {
      // silent
    }
  };

  return (
    <div
      className="shrink-0 p-4"
      style={{ borderTop: '1.5px solid var(--border)', background: 'var(--cream)' }}
    >
      {/* Profile row */}
      <div className="flex items-center gap-3 mb-3">
        {/* Avatar with ring */}
        <div className="relative shrink-0">
          <div
            className="w-10 h-10 rounded-full ring-2 ring-offset-1"
            style={{ backgroundColor: currentUser.color }}
          />
          {onCooldown && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-amber-400 rounded-full border-2 border-white" />
          )}
        </div>

        {/* Name / edit */}
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                maxLength={20}
                className="flex-1 text-sm font-semibold rounded-lg px-2 py-1 outline-none min-w-0"
                style={{
                  background: 'white',
                  border: '1.5px solid var(--orange)',
                  color: 'var(--text)',
                }}
              />
              <button
                onClick={handleSave}
                disabled={saving}
                className="text-xs px-2 py-1 rounded-lg font-bold text-white disabled:opacity-50"
                style={{ background: 'var(--orange)' }}
              >
                {saving ? '…' : '✓'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>
                {currentUser.username}
              </span>
              <button
                onClick={() => { setUsername(currentUser.username); setEditing(true); }}
                className="shrink-0 rounded p-0.5 transition-colors hover:opacity-70"
                style={{ color: 'var(--text-muted)' }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            </div>
          )}
          {/* Stats */}
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-bold" style={{ color: 'var(--orange)' }}>
              {currentUser.tile_count ?? 0} tiles
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              · {currentUser.score ?? 0} pts
            </span>
          </div>
        </div>
      </div>

      {/* Color picker */}
      <div>
        <div className="text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
          Your color
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_PALETTE.map((color) => (
            <button
              key={color}
              onClick={() => handleColorSelect(color)}
              className="w-5 h-5 rounded-full transition-all hover:scale-125 focus:outline-none"
              style={{
                backgroundColor: color,
                boxShadow:
                  color === currentUser.color
                    ? `0 0 0 2px white, 0 0 0 3.5px ${color}`
                    : undefined,
                transform: color === currentUser.color ? 'scale(1.2)' : undefined,
              }}
              title={color}
            />
          ))}
        </div>
      </div>

      {/* Cooldown bar */}
      {onCooldown && <CooldownBar remaining={cooldownRemaining} total={3000} />}
    </div>
  );
};

const CooldownBar: React.FC<{ remaining: number; total: number }> = ({
  remaining: initialRemaining,
  total,
}) => {
  const [remaining, setRemaining] = useState(initialRemaining);

  useEffect(() => {
    setRemaining(initialRemaining);
    if (initialRemaining <= 0) return;
    const interval = setInterval(() => {
      setRemaining((r) => {
        if (r <= 100) { clearInterval(interval); return 0; }
        return r - 100;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [initialRemaining]);

  const pct = Math.min(100, (remaining / total) * 100);

  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs font-semibold mb-1">
        <span style={{ color: 'var(--text-muted)' }}>Cooldown</span>
        <span style={{ color: '#f59e0b' }}>{(remaining / 1000).toFixed(1)}s</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, #f59e0b, #fde047)',
            transition: 'none',
          }}
        />
      </div>
    </div>
  );
};

export default UserPanel;
