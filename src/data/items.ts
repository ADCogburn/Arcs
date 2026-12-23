/**
 * Every item a tile can show. This is the only file to touch when adding items
 * or swapping icons. Icons are files in public/icons.
 */
export interface Item {
  id: string;
  name: string;
  /** Where the item comes from. Shown in small text under the name. */
  source: string;
  icon: string;
}

export const items: Item[] = [
  { id: 'deadeye-prayer-scroll', name: 'Deadeye prayer scroll', source: 'Royal Titans', icon: 'deadeye-prayer-scroll.svg' },
  { id: 'bow-of-faerdhinen', name: 'Bow of Faerdhinen', source: 'Corrupted Gauntlet', icon: 'bow-of-faerdhinen.svg' },
  { id: 'bandos-armour', name: 'Bandos armour', source: 'General Graardor', icon: 'bandos-armour.svg' },
  { id: 'osmumtens-fang', name: "Osmumten's fang", source: 'Tombs of Amascut', icon: 'osmumtens-fang.svg' },
];

const byId = new Map(items.map((item) => [item.id, item]));

export function getItem(id: string): Item {
  const item = byId.get(id);
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}

export const iconUrl = (item: Item) => `${import.meta.env.BASE_URL}icons/${item.icon}`;
