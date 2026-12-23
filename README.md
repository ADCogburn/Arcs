# OSRS Arcs

A free website for planning an Old School RuneScape progression path as a graph of items. A fan project, not affiliated with Jagex.

```
npm install
npm run dev      # local site
npm test         # tests for the arc logic
npm run build    # type check, then a static site in dist/
```

- `src/data/items.ts` lists every item: id, name, source, icon. Icon files are in `public/icons`.
- `src/arc` is the arc itself (tiles, links, direction) and the changes that can be made to it. It knows nothing about the screen.
- `src/canvas` draws it with React Flow.

The icons are placeholder drawings from the prototype.

`docs/brainstorming.md` is the original idea for the project.
