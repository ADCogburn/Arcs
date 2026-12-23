import { expect, test } from 'vitest';
import { addItem, flipArc, linksLeadingTo, moveTile } from './arc';
import { starterArc } from './starter';

const ITEM = 'osmumtens-fang';

test('an item added on the far side goes after the tile', () => {
  const { arc, tile } = addItem(starterArc, 't3', 'right', ITEM);
  expect(tile).toMatchObject({ x: 27, y: 5 });
  expect(arc.links.at(-1)).toEqual({ from: 't3', to: tile.id });
});

test('an item added on the side facing the start goes before the tile', () => {
  const { arc, tile } = addItem(starterArc, 't1', 'left', ITEM);
  expect(tile).toMatchObject({ x: -9, y: 5 });
  expect(arc.links.at(-1)).toEqual({ from: tile.id, to: 't1' });
});

test('repeated adds from one tile fan out without overlapping', () => {
  let arc = starterArc;
  const spots = [];
  for (let i = 0; i < 3; i++) {
    const added = addItem(arc, 't3', 'right', ITEM);
    arc = added.arc;
    spots.push([added.tile.x, added.tile.y]);
  }
  expect(spots).toEqual([[27, 5], [27, 10], [27, 0]]);
  expect(new Set(arc.tiles.map((t) => t.id)).size).toBe(arc.tiles.length);
});

test('flipping twice gives back the same arc', () => {
  expect(flipArc(starterArc).tiles[1]).toMatchObject({ x: 0, y: 9 });
  expect(flipArc(flipArc(starterArc))).toEqual(starterArc);
});

test('the path to a tile reaches the start, and a loop does not hang it', () => {
  expect(linksLeadingTo(starterArc, 't3')).toEqual(new Set(['t1>t2', 't2>t3']));
  expect(linksLeadingTo(starterArc, 't1').size).toBe(0);
  const loop = { ...starterArc, links: [...starterArc.links, { from: 't3', to: 't1' }] };
  expect(linksLeadingTo(loop, 't1').size).toBe(3);
});

test('moving a tile to where it already is changes nothing', () => {
  expect(moveTile(starterArc, 't1', 0, 5)).toBe(starterArc);
});
