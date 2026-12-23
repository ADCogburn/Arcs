/** The arc itself, with no knowledge of React or of how it is drawn. */

export type Side = 'left' | 'right' | 'top' | 'bottom';

/** Which way the arc reads: left to right, or top to bottom. */
export type Direction = 'right' | 'down';

export interface Tile {
  id: string;
  /** Id of an entry in data/items.ts. */
  item: string;
  /** Top-left corner, in grid squares. */
  x: number;
  y: number;
}

export interface Link {
  from: string;
  to: string;
}

export interface Arc {
  name: string;
  direction: Direction;
  tiles: Tile[];
  links: Link[];
}

/** Unit step from a tile towards each side. */
export const OUTWARD: Record<Side, readonly [x: number, y: number]> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
};

/** The side the next step goes on, and the side facing the start. */
export const nextSide = (direction: Direction): Side => (direction === 'right' ? 'right' : 'bottom');
export const previousSide = (direction: Direction): Side => (direction === 'right' ? 'left' : 'top');

export const linkId = (link: Link) => `${link.from}>${link.to}`;

export function moveTile(arc: Arc, id: string, x: number, y: number): Arc {
  const tile = arc.tiles.find((t) => t.id === id);
  if (!tile || (tile.x === x && tile.y === y)) return arc;
  return { ...arc, tiles: arc.tiles.map((t) => (t === tile ? { ...t, x, y } : t)) };
}

/** Swaps between left to right and top to bottom. */
export function flipArc(arc: Arc): Arc {
  return {
    ...arc,
    direction: arc.direction === 'right' ? 'down' : 'right',
    tiles: arc.tiles.map((t) => ({ ...t, x: t.y, y: t.x })),
  };
}

/** Gap from tile to new tile, in squares: roomier along the arc than across it. */
const STEP_ALONG = 9;
const STEP_ACROSS = 7;
/** Tiles closer than this on both axes would touch. */
const CLEARANCE = 4;
const SLIDE = 5;

/**
 * Adds an item off one side of a tile, already linked. The side facing the
 * start puts it before the tile; any other side puts it after. If the spot is
 * taken it slides out to the nearest free one, so repeated adds form branches.
 */
export function addItem(arc: Arc, besideId: string, side: Side, item: string): { arc: Arc; tile: Tile } {
  const beside = arc.tiles.find((t) => t.id === besideId);
  if (!beside) throw new Error(`Unknown tile: ${besideId}`);

  const [dx, dy] = OUTWARD[side];
  const along = (dx !== 0) === (arc.direction === 'right');
  const step = along ? STEP_ALONG : STEP_ACROSS;
  const isFree = (x: number, y: number) =>
    !arc.tiles.some((t) => Math.abs(t.x - x) < CLEARANCE && Math.abs(t.y - y) < CLEARANCE);

  let x = beside.x + dx * step;
  let y = beside.y + dy * step;
  // Try alternate sides, further out each time: +5, -5, +10, -10...
  for (let i = 1; !isFree(x, y); i++) {
    const slide = SLIDE * Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    if (dx) y = beside.y + slide;
    else x = beside.x + slide;
  }

  const tile: Tile = { id: nextTileId(arc), item, x, y };
  const link: Link =
    side === previousSide(arc.direction) ? { from: tile.id, to: besideId } : { from: besideId, to: tile.id };
  return { arc: { ...arc, tiles: [...arc.tiles, tile], links: [...arc.links, link] }, tile };
}

function nextTileId(arc: Arc): string {
  const used = new Set(arc.tiles.map((t) => t.id));
  let n = arc.tiles.length + 1;
  while (used.has(`t${n}`)) n++;
  return `t${n}`;
}

/** Ids of every link that leads up to a tile, all the way back to the start. */
export function linksLeadingTo(arc: Arc, tileId: string): Set<string> {
  const found = new Set<string>();
  const queue = [tileId];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const link of arc.links) {
      if (link.to !== id || found.has(linkId(link))) continue;
      found.add(linkId(link));
      queue.push(link.from);
    }
  }
  return found;
}
