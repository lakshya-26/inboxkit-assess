import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// StrictMode intentionally double-invokes effects in dev to detect side-effects.
// This breaks Socket.IO listener registration — each tile:claimed would fire twice
// and produce duplicate toasts. We deliberately opt out here since we manage
// the socket as a singleton with explicit cleanup.
createRoot(document.getElementById('root')!).render(<App />);
