import { Position, ReactFlow, ReactFlowProvider, useReactFlow, type OnNodesChange } from '@xyflow/react';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  addItem,
  flipArc,
  linkId,
  linksLeadingTo,
  moveTile,
  nextSide,
  type Arc,
  type Side,
} from '../arc/arc';
import { HEADER_HEIGHT, MAX_ZOOM, MIN_ZOOM, SQUARE, TILE, clamp, fitView, panToShow, spotUnder, zoomAround } from './geometry';
import type { Spot } from './geometry';
import { ItemLink, type LinkEdge } from './ItemLink';
import { ItemTile, TileActionsContext, type TileActions, type TileNode } from './ItemTile';
import { GraphPaper, PlusButton, Tooltip, ZoomBar } from './Overlays';

const nodeTypes = { tile: ItemTile };
const edgeTypes = { link: ItemLink };

// Every tile is the same size, so React Flow is told where the connection points
// in ItemTile are and can draw links on the first paint, before it has measured
// anything. ItemLink works out the real route from the tiles' positions.
const centre = { x: TILE / 2, y: TILE / 2, width: 0, height: 0 };
const handles = [
  { ...centre, type: 'source' as const, position: Position.Right },
  { ...centre, type: 'target' as const, position: Position.Left },
];
const tileSize = { width: TILE, height: TILE };

// Until the item picker exists, the plus always adds this item, as the prototype does.
const STAND_IN_ITEM = 'osmumtens-fang';

const ARROW_KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface CanvasProps {
  arc: Arc;
  onArcChange: (update: (arc: Arc) => Arc) => void;
  onAddItem: () => void;
}

export function Canvas(props: CanvasProps) {
  return (
    <ReactFlowProvider>
      <ArcFlow {...props} />
    </ReactFlowProvider>
  );
}

function ArcFlow({ arc, onArcChange, onAddItem }: CanvasProps) {
  const flow = useReactFlow();
  const host = useRef<HTMLElement>(null);
  /** The tile whose name is showing. */
  const [activeId, setActiveId] = useState<string | null>(null);
  /** The tile edge that is showing a plus. */
  const [spot, setSpot] = useState<Spot | null>(null);
  /** The tile being dragged. */
  const [heldId, setHeldId] = useState<string | null>(null);
  /** Tiles added since the page opened, which pop in. */
  const [freshIds, setFreshIds] = useState<ReadonlySet<string>>(new Set());
  /** Once someone has moved the view, resizing the window no longer re-fits it. */
  const viewMoved = useRef(false);

  const canvasSize = () => ({ width: host.current!.clientWidth, height: host.current!.clientHeight });
  const pointOnCanvas = (e: { clientX: number; clientY: number }) => {
    const bounds = host.current!.getBoundingClientRect();
    return { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
  };
  const clearHover = () => {
    setActiveId(null);
    setSpot(null);
  };

  const nodes = useMemo(
    () =>
      arc.tiles.map((tile): TileNode => {
        const held = tile.id === heldId;
        return {
          id: tile.id,
          type: 'tile',
          position: { x: tile.x * SQUARE, y: tile.y * SQUARE },
          ...tileSize,
          measured: tileSize,
          handles,
          zIndex: held ? 1 : 0,
          data: { item: tile.item, lit: tile.id === activeId, held, fresh: freshIds.has(tile.id) },
        };
      }),
    [arc.tiles, activeId, heldId, freshIds],
  );

  const edges = useMemo(() => {
    const lit = activeId ? linksLeadingTo(arc, activeId) : null;
    return arc.links.map((link): LinkEdge => {
      const id = linkId(link);
      return {
        id,
        type: 'link',
        source: link.from,
        target: link.to,
        data: { lit: !!lit?.has(id), fresh: freshIds.has(link.from) || freshIds.has(link.to) },
      };
    });
  }, [arc, activeId, freshIds]);

  const onNodesChange: OnNodesChange<TileNode> = (changes) => {
    for (const change of changes.getByType('position')) {
      if (!change.position) continue;
      const { x, y } = change.position;
      onArcChange((a) => moveTile(a, change.id, Math.round(x / SQUARE), Math.round(y / SQUARE)));
    }
  };

  // --- View -----------------------------------------------------------------

  const fit = (tiles = arc.tiles) => {
    viewMoved.current = false;
    flow.setViewport(fitView(tiles, canvasSize()));
  };

  const zoomFromCentre = (change: (zoom: number) => number) => {
    viewMoved.current = true;
    const { width, height } = canvasSize();
    const view = flow.getViewport();
    flow.setViewport(zoomAround(view, change(view.zoom), { x: width / 2, y: height / 2 }));
  };

  const flip = () => {
    const flipped = flipArc(arc);
    onArcChange(() => flipped);
    setSpot(null);
    fit(flipped.tiles);
  };

  const onResize = useEffectEvent(() => {
    if (!viewMoved.current) fit();
  });

  // Scrolling pans, and pinching a trackpad or holding Ctrl or Cmd zooms.
  const onWheel = useEffectEvent((e: WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    viewMoved.current = true;
    const unit = e.deltaMode ? 16 : 1;
    const view = flow.getViewport();
    if (e.ctrlKey || e.metaKey) {
      const zoom = view.zoom * Math.exp(-clamp(e.deltaY * unit, -40, 40) * 0.01);
      flow.setViewport(zoomAround(view, zoom, pointOnCanvas(e)));
    } else {
      flow.setViewport({ ...view, x: view.x - e.deltaX * unit, y: view.y - e.deltaY * unit });
    }
  });

  const onEscape = useEffectEvent(clearHover);

  useEffect(() => {
    const element = host.current!;
    const observer = new ResizeObserver(() => onResize());
    const wheel = (e: WheelEvent) => onWheel(e);
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onEscape();
    observer.observe(element);
    // React's own wheel listeners are passive, so they cannot stop the page zooming.
    element.addEventListener('wheel', wheel, { passive: false, capture: true });
    window.addEventListener('keydown', key);
    return () => {
      observer.disconnect();
      element.removeEventListener('wheel', wheel, { capture: true });
      window.removeEventListener('keydown', key);
    };
  }, []);

  // --- Adding ---------------------------------------------------------------

  const add = (besideId: string, side: Side) => {
    const { arc: next, tile } = addItem(arc, besideId, side, STAND_IN_ITEM);
    onArcChange(() => next);
    setFreshIds((ids) => new Set(ids).add(tile.id));
    viewMoved.current = true;
    const target = panToShow(tile, flow.getViewport(), canvasSize());
    if (target) {
      flow.setViewport(target, reducedMotion() ? {} : { duration: 260, ease: easeOut, interpolate: 'linear' });
    }
  };

  // --- Hover, focus and touch -----------------------------------------------

  const offerPlusNear = (e: PointerEvent) => {
    if ((e.target as Element).closest('.zoom-bar, .add-item')) return setSpot(null);
    const pointer = pointOnCanvas(e);
    setSpot((current) => spotUnder(pointer, arc.tiles, flow.getViewport(), current));
  };

  const tileActions: TileActions = {
    enter(id, e) {
      if (!heldId && !(e.pointerType === 'mouse' && e.buttons)) setActiveId(id);
    },
    leave(e) {
      if (!heldId && e.pointerType === 'mouse') setActiveId(null);
    },
    press(id, e) {
      if (e.button || heldId) return;
      // Capturing the pointer guarantees a release, wherever it is let go.
      e.currentTarget.setPointerCapture(e.pointerId);
      flow.setViewport(flow.getViewport()); // stops a pan still in progress
      setHeldId(id);
      setActiveId(id);
      setSpot(null);
    },
    release(id, e) {
      setHeldId(null);
      if (e.pointerType === 'mouse') offerPlusNear(e);
      // Touch has no hover, so a tap offers the plus.
      else setSpot({ tileId: id, side: nextSide(arc.direction) });
    },
    focus(id, e) {
      setActiveId(id);
      if (e.currentTarget.matches(':focus-visible')) setSpot({ tileId: id, side: nextSide(arc.direction) });
    },
    blur(e) {
      if (heldId) return;
      setActiveId(null);
      if (!e.relatedTarget?.closest('.plus')) setSpot(null);
    },
    key(id, e) {
      const step = ARROW_KEYS[e.key];
      if (step) {
        e.preventDefault();
        onArcChange((a) => {
          const tile = a.tiles.find((t) => t.id === id);
          return tile ? moveTile(a, id, tile.x + step[0], tile.y + step[1]) : a;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        add(id, nextSide(arc.direction));
      }
    },
  };

  const activeTile = arc.tiles.find((t) => t.id === activeId) ?? null;
  const spotTile = arc.tiles.find((t) => t.id === spot?.tileId) ?? null;

  return (
    <main
      ref={host}
      className="canvas"
      aria-label="Arc canvas"
      onPointerDownCapture={(e) => {
        if (e.button > 1 || (e.target as Element).closest('button')) return;
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        clearHover();
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && !e.buttons && !heldId) offerPlusNear(e);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && !heldId) setSpot(null);
      }}
    >
      <TileActionsContext value={tileActions}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onMove={(event) => {
            // Moves made by code carry no event.
            if (event) viewMoved.current = true;
          }}
          defaultViewport={fitView(arc.tiles, { width: innerWidth, height: innerHeight - HEADER_HEIGHT })}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          snapToGrid
          snapGrid={[SQUARE, SQUARE]}
          // Any higher, and a drag loses its first few pixels and can land a square short.
          nodeDragThreshold={0}
          panOnDrag={[0, 1]}
          autoPanOnNodeDrag={false}
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          disableKeyboardA11y
          deleteKeyCode={null}
          selectionKeyCode={null}
          multiSelectionKeyCode={null}
          panActivationKeyCode={null}
          zoomActivationKeyCode={null}
        >
          <GraphPaper />
        </ReactFlow>
      </TileActionsContext>
      <button type="button" className="button add-item" onClick={onAddItem}>
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M8 2v12M2 8h12" />
        </svg>
        Add item
      </button>
      <ZoomBar direction={arc.direction} onFlip={flip} onZoom={zoomFromCentre} onFit={() => fit()} />
      <PlusButton
        spot={spot && spotTile && { tile: spotTile, side: spot.side }}
        onAdd={() => spot && add(spot.tileId, spot.side)}
      />
      <Tooltip
        tile={activeTile}
        plus={spot && spot.tileId === activeId ? spot.side : null}
        direction={arc.direction}
        canvas={canvasSize}
      />
    </main>
  );
}
