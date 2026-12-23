import type { Arc } from './arc';

/** The arc a new visitor sees. */
export const starterArc: Arc = {
  name: 'Deadeye to Bandos',
  direction: 'right',
  tiles: [
    { id: 't1', item: 'deadeye-prayer-scroll', x: 0, y: 5 },
    { id: 't2', item: 'bow-of-faerdhinen', x: 9, y: 0 },
    { id: 't3', item: 'bandos-armour', x: 18, y: 5 },
  ],
  links: [
    { from: 't1', to: 't2' },
    { from: 't2', to: 't3' },
  ],
};
