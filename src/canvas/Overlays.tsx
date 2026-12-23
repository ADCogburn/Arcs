import { useViewport } from '@xyflow/react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Direction, Side, Tile } from '../arc/arc';
import { getItem } from '../data/items';
import { SQUARE, plusPosition, tipPosition, type Size } from './geometry';

const at = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` });

/** Keeps the last real value, so something fading out does not change on the way. */
function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}

/** Graph paper: 20 px squares with a stronger line every fifth. */
export function GraphPaper() {
  const { x, y, zoom } = useViewport();
  const small = `${SQUARE * zoom}px ${SQUARE * zoom}px`;
  const large = `${SQUARE * zoom * 5}px ${SQUARE * zoom * 5}px`;
  return (
    <div
      className="graph-paper"
      style={{ backgroundSize: `${large}, ${large}, ${small}, ${small}`, backgroundPosition: `${x}px ${y}px` }}
    />
  );
}

export function PlusButton({ spot, onAdd }: { spot: { tile: Tile; side: Side } | null; onAdd: () => void }) {
  const view = useViewport();
  const tile = useLast(spot?.tile ?? null);
  const side = useLast(spot?.side ?? null);
  const point = tile && side ? plusPosition(tile, side, view) : { x: 0, y: 0 };
  return (
    <button
      type="button"
      className={`plus${spot ? ' shown' : ''}`}
      style={at(point.x, point.y)}
      tabIndex={-1}
      aria-label="Add an item here"
      // A double click adds one item, not two.
      onClick={(e) => spot && e.detail < 2 && onAdd()}
    >
      <svg width="14" height="14" viewBox="0 0 14 14">
        <path d="M7 1v12M1 7h12" />
      </svg>
    </button>
  );
}

interface TooltipProps {
  tile: Tile | null;
  plus: Side | null;
  direction: Direction;
  canvas: () => Size;
}

export function Tooltip({ tile, plus, direction, canvas }: TooltipProps) {
  const view = useViewport();
  const ref = useRef<HTMLDivElement>(null);
  const shown = useLast(tile);
  const item = shown && getItem(shown.item);

  // Placed by hand after layout, because it depends on how wide the name came out.
  useLayoutEffect(() => {
    const tip = ref.current;
    if (!tip || !tile) return;
    const { x, y } = tipPosition(
      tile,
      view,
      { width: tip.offsetWidth, height: tip.offsetHeight },
      canvas(),
      direction,
      plus,
    );
    tip.style.transform = `translate(${x}px, ${y}px)`;
  });

  return (
    <div ref={ref} role="tooltip" className={`tip${tile ? ' shown' : ''}`}>
      <b>{item?.name}</b>
      <span>{item?.source}</span>
    </div>
  );
}

interface ZoomBarProps {
  direction: Direction;
  onFlip: () => void;
  onZoom: (change: (zoom: number) => number) => void;
  onFit: () => void;
}

export function ZoomBar({ direction, onFlip, onZoom, onFit }: ZoomBarProps) {
  const { zoom } = useViewport();
  const flipLabel =
    direction === 'down'
      ? 'Top to bottom. Switch to left to right'
      : 'Left to right. Switch to top to bottom';
  return (
    <div className="zoom-bar">
      <button type="button" onClick={onFlip} title={flipLabel} aria-label={flipLabel}>
        <svg width="20" height="20" viewBox="0 0 20 20" className={direction === 'down' ? 'quarter-turn' : undefined}>
          <rect x="1.5" y="7" width="6" height="6" rx="1.5" />
          <path d="M10.5 10h8M15 6.5l3.5 3.5L15 13.5" />
        </svg>
      </button>
      <button type="button" onClick={() => onZoom((z) => z / 1.25)} aria-label="Zoom out">
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M2 8h12" />
        </svg>
      </button>
      <button type="button" className="percent" onClick={() => onZoom(() => 1)} aria-label="Reset zoom to 100%">
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" onClick={() => onZoom((z) => z * 1.25)} aria-label="Zoom in">
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M8 2v12M2 8h12" />
        </svg>
      </button>
      <button type="button" onClick={onFit} aria-label="Fit arc to screen">
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
        </svg>
      </button>
    </div>
  );
}
