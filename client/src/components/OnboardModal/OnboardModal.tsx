import React, { useState } from 'react';
import { COLOR_PALETTE } from '../../utils/colorUtils';

interface OnboardModalProps {
  defaultId: string;
  defaultColor: string;
  onSubmit: (username: string, color: string) => Promise<void>;
}

const OnboardModal: React.FC<OnboardModalProps> = ({ defaultColor, onSubmit }) => {
  const [username, setUsername] = useState('');
  const [color, setColor] = useState(defaultColor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) { setError('Pick a name'); return; }
    if (trimmed.length < 2) { setError('At least 2 characters'); return; }
    if (trimmed.length > 20) { setError('Max 20 characters'); return; }

    setLoading(true);
    setError('');
    try {
      await onSubmit(trimmed, color);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(255,252,245,0.85)', backdropFilter: 'blur(8px)' }}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{
          background: 'white',
          border: '2px solid var(--border)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
          animation: 'bounceIn 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards',
        }}
      >
        {/* Orange gradient header strip */}
        <div
          className="px-7 pt-8 pb-5 text-center"
          style={{ background: 'linear-gradient(135deg, var(--orange) 0%, var(--gold) 100%)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-3 text-4xl font-black text-white">
            G
          </div>
          <h2 className="text-white font-black text-2xl uppercase tracking-tight">
            GridWars
          </h2>
          <p className="text-white/80 text-sm mt-1">
            Claim tiles. Dominate the board.
          </p>
        </div>

        {/* Form */}
        <div className="px-7 py-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label
                className="block text-xs font-black uppercase tracking-widest mb-2"
                style={{ color: 'var(--text-muted)' }}
              >
                Your name
              </label>
              <input
                autoFocus
                type="text"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(''); }}
                placeholder="e.g. TileHunter"
                maxLength={20}
                className="w-full rounded-xl px-4 py-3 text-sm font-semibold outline-none transition-all"
                style={{
                  background: 'var(--cream)',
                  border: `1.5px solid ${error ? '#fca5a5' : 'var(--border)'}`,
                  color: 'var(--text)',
                }}
                onFocus={(e) => (e.target.style.borderColor = 'var(--orange)')}
                onBlur={(e) => (e.target.style.borderColor = error ? '#fca5a5' : 'var(--border)')}
              />
              {error && (
                <p className="text-xs font-semibold mt-1.5" style={{ color: '#ef4444' }}>
                  {error}
                </p>
              )}
            </div>

            {/* Color picker */}
            <div>
              <label
                className="block text-xs font-black uppercase tracking-widest mb-2"
                style={{ color: 'var(--text-muted)' }}
              >
                Your color
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTE.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    className="w-6 h-6 rounded-full transition-all hover:scale-110 focus:outline-none"
                    style={{
                      backgroundColor: c,
                      boxShadow: color === c ? `0 0 0 2.5px white, 0 0 0 4px ${c}` : undefined,
                      transform: color === c ? 'scale(1.2)' : undefined,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: 'var(--cream)', border: '1.5px solid var(--border)' }}
            >
              <div
                className="w-9 h-9 rounded-full shrink-0 ring-2 ring-white ring-offset-1"
                style={{ backgroundColor: color }}
              />
              <div>
                <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                  {username || <span style={{ color: 'var(--text-muted)' }}>Your name here</span>}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Ready to enter the grid
                </div>
              </div>
            </div>

            {/* CTA */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Joining…' : 'Enter the Grid →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OnboardModal;
