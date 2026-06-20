import React, { useRef, useState, useCallback, useEffect } from 'react';
import Tile from './Tile';
import { useGrid } from '../../hooks/useGrid';
import { useAppStore } from '../../store/useAppStore';
import './Grid.css';

const GRID_COLS = 40;

const Grid: React.FC = () => {
  const { tiles, claimTile, rejectedTileId, claimedTileId } = useGrid();
  const { currentUser, zoom, setZoom } = useAppStore();

  const viewportRef = useRef<HTMLDivElement>(null);

  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const panOffset = useRef({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || e.altKey) {
      isPanning.current = true;
      setPanning(true);
      panStart.current = { x: e.clientX - panOffset.current.x, y: e.clientY - panOffset.current.y };
      e.preventDefault();
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning.current) return;
    const newX = e.clientX - panStart.current.x;
    const newY = e.clientY - panStart.current.y;
    panOffset.current = { x: newX, y: newY };
    setOffset({ x: newX, y: newY });
  }, []);

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
    setPanning(false);
  }, []);

  // Touch pan support
  const touchStart = useRef({ x: 0, y: 0 });
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchStart.current = { x: t.clientX - panOffset.current.x, y: t.clientY - panOffset.current.y };
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const newX = t.clientX - touchStart.current.x;
      const newY = t.clientY - touchStart.current.y;
      panOffset.current = { x: newX, y: newY };
      setOffset({ x: newX, y: newY });
    }
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.12 : 0.12;
      const { zoom: z, setZoom: sz } = useAppStore.getState();
      sz(z + delta);
    },
    []
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const zoomIn = () => setZoom(zoom + 0.2);
  const zoomOut = () => setZoom(zoom - 0.2);
  const resetZoom = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    panOffset.current = { x: 0, y: 0 };
  };

  if (tiles.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl animate-pulse"
            style={{ background: 'linear-gradient(135deg, var(--orange), var(--gold))' }}
          />
          <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
            Loading grid…
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-2 shrink-0">
        <div className="zoom-controls">
          <button className="zoom-btn" onClick={zoomOut} title="Zoom out">−</button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button className="zoom-btn" onClick={zoomIn} title="Zoom in">+</button>
          <button
            className="zoom-btn text-xs px-2"
            style={{ minWidth: 36, fontSize: 10 }}
            onClick={resetZoom}
          >
            FIT
          </button>
        </div>
        <span className="zoom-hint hidden sm:inline">Alt+drag to pan · scroll to zoom · touch to pan</span>
      </div>

      {/* Grid viewport */}
      <div
        ref={viewportRef}
        className={`grid-viewport ${panning ? 'is-panning' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      >
        <div
          className="grid-pan-container"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <div
            className="grid-canvas"
            style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 13px)` }}
          >
            {tiles.map((tile) => (
              <Tile
                key={tile.id}
                tile={tile}
                isOwned={tile.owner_id === currentUser?.id}
                isRejected={rejectedTileId === tile.id}
                isClaimed={claimedTileId === tile.id}
                onClick={claimTile}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Grid;
