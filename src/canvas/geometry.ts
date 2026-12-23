import type { Viewport } from '@xyflow/react';
import { OUTWARD, type Direction, type Side, type Tile } from '../arc/arc';

/** Sizes in canvas pixels at 100% zoom. */
export const SQUARE = 20;
export const TILE = 60;
/** Height of the top bar, which matches .top-bar in styles.css. */
export const HEADER_HEIGHT = 60;
export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 2.5;

/** Distance from a tile's edge to the centre of the plus, in screen pixels. */
export const PLUS_GAP = 20;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Spot {
  tileId: string;
  side: Side;
}

const SIDES: Side[] = ['right', 'left', 'bottom', 'top'];

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A tile's square on screen, relative to the canvas. */
export function tileOnScreen(tile: Tile, view: Viewport) {
  return {
    x: view.x + tile.x * SQUARE * view.zoom,
    y: view.y + tile.y * SQUARE * view.zoom,
    size: TILE * view.zoom,
  };
}

/** Centre of the plus button for one side of a tile, on screen. */
export function plusPosition(tile: Tile, side: Side, view: Viewport): Point {
  const { x, y, size } = tileOnScreen(tile, view);
  const [dx, dy] = OUTWARD[side];
  const reach = size / 2 + PLUS_GAP;
  return { x: x + size / 2 + dx * reach, y: y + size / 2 + dy * reach };
}

/**
 * Which edge the pointer is on, if any. The current spot is held while the
 * pointer is close to its plus, so the button can be reached.
 */
export function spotUnder(pointer: Point, tiles: Tile[], view: Viewport, current: Spot | null): Spot | null {
  let best: Spot | null = null;
  let bestDistance = Infinity;

  for (const tile of tiles) {
    const { x, y, size } = tileOnScreen(tile, view);
    const right = x + size;
    const bottom = y + size;
    // How far the pointer is past each edge. Negative is inside the tile.
    const past: Record<Side, number> = {
      left: x - pointer.x,
      right: pointer.x - right,
      top: y - pointer.y,
      bottom: pointer.y - bottom,
    };
    const outsideX = Math.max(past.left, past.right, 0);
    const outsideY = Math.max(past.top, past.bottom, 0);

    for (const side of SIDES) {
      const beyond = past[side];
      const sideways = OUTWARD[side][0] ? outsideY : outsideX;
      if (beyond < -Math.min(12, size * 0.22) || beyond > PLUS_GAP + 14 || sideways > 4) continue;
      const distance = Math.hypot(beyond, sideways);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { tileId: tile.id, side };
      }
    }
  }

  const held = current && tiles.find((t) => t.id === current.tileId);
  if (current && held) {
    const plus = plusPosition(held, current.side, view);
    const distance = Math.hypot(pointer.x - plus.x, pointer.y - plus.y);
    if (distance < 24 || (distance < 56 && !best)) return current;
  }
  return best;
}

/** The view that shows the whole arc, centred, never above 100%. */
export function fitView(tiles: Tile[], canvas: Size): Viewport {
  if (!tiles.length) return { x: canvas.width / 2, y: canvas.height / 2, zoom: 1 };
  const xs = tiles.map((t) => t.x * SQUARE);
  const ys = tiles.map((t) => t.y * SQUARE);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) + TILE - left;
  const height = Math.max(...ys) + TILE - top;
  // The taller margin leaves room for the buttons in the corners.
  const zoom = Math.max(MIN_ZOOM, Math.min(1, (canvas.width - 48) / width, (canvas.height - 180) / height));
  return {
    x: Math.round((canvas.width - width * zoom) / 2 - left * zoom),
    y: Math.round((canvas.height - height * zoom) / 2 - top * zoom),
    zoom,
  };
}

/** Zooms while keeping one screen point still. */
export function zoomAround(view: Viewport, zoom: number, centre: Point): Viewport {
  const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const ratio = next / view.zoom;
  return {
    x: centre.x - (centre.x - view.x) * ratio,
    y: centre.y - (centre.y - view.y) * ratio,
    zoom: next,
  };
}

/** The smallest pan that brings a tile into view, or null if it already is. */
export function panToShow(tile: Tile, view: Viewport, canvas: Size): Viewport | null {
  const margin = 70;
  const { x, y, size } = tileOnScreen(tile, view);
  const shift = (start: number, length: number) => {
    if (start < margin) return margin - start;
    return Math.min(0, length - margin - size - start);
  };
  const dx = shift(x, canvas.width);
  const dy = shift(y, canvas.height);
  return dx || dy ? { x: view.x + dx, y: view.y + dy, zoom: view.zoom } : null;
}

/** Where the name goes. `plus` is the side showing a plus button, to keep clear of. */
export function tipPosition(
  tile: Tile,
  view: Viewport,
  tip: Size,
  canvas: Size,
  direction: Direction,
  plus: Side | null,
): Point {
  const { x, y, size } = tileOnScreen(tile, view);
  const gap = (side: Side) => (plus === side ? PLUS_GAP + 22 : 10);
  const maxX = canvas.width - tip.width - 12;

  // Top to bottom, the name sits beside the tile so it never covers the link above.
  if (direction === 'down') {
    const onRight = x + size + gap('right');
    const beside = onRight <= maxX ? onRight : x - gap('left') - tip.width;
    if (beside >= 12) return { x: beside, y: y + (size - tip.height) / 2 };
  }

  const above = y - tip.height - gap('top');
  return {
    x: Math.min(Math.max(x + size / 2 - tip.width / 2, 12), maxX),
    y: above > 8 ? above : y + size + gap('bottom'),
  };
}

const CORNER = 12;
const ARROW = 7;

/** A right-angled link with rounded corners, from the facing side of one tile to the other. */
export function routeLink(from: Point, to: Point): { line: string; arrow: string } {
  const half = TILE / 2;
  const horizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);

  // Work in "along" and "across" so both orientations share the same maths.
  const [along0, across0, along1, across1] = horizontal
    ? [from.x + half, from.y + half, to.x + half, to.y + half]
    : [from.y + half, from.x + half, to.y + half, to.x + half];
  const at = (along: number, across: number) => (horizontal ? `${along} ${across}` : `${across} ${along}`);

  const forward = Math.sign(along1 - along0) || 1;
  const turn = Math.sign(across1 - across0);
  const start = along0 + forward * (half + 1);
  const end = along1 - forward * (half + 9);
  const middle = (along0 + along1) / 2;

  let line = `M${at(start, across0)}`;
  if (turn) {
    const r = Math.min(CORNER, Math.abs(across1 - across0) / 2, Math.abs(middle - start), Math.abs(end - middle));
    line += `L${at(middle - forward * r, across0)}Q${at(middle, across0)} ${at(middle, across0 + turn * r)}`;
    line += `L${at(middle, across1 - turn * r)}Q${at(middle, across1)} ${at(middle + forward * r, across1)}`;
  }
  line += `L${at(end, across1)}`;

  const base = end - forward;
  const arrow = `M${at(base, across1 - 5)}L${at(end + forward * ARROW, across1)}L${at(base, across1 + 5)}Z`;
  return { line, arrow };
}
