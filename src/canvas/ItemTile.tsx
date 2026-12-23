import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { createContext, use, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { getItem, iconUrl } from '../data/items';

export type TileNode = Node<{ item: string; lit: boolean; held: boolean; fresh: boolean }, 'tile'>;

export interface TileActions {
  enter(id: string, event: PointerEvent<HTMLElement>): void;
  leave(event: PointerEvent<HTMLElement>): void;
  press(id: string, event: PointerEvent<HTMLElement>): void;
  release(id: string, event: PointerEvent<HTMLElement>): void;
  focus(id: string, event: FocusEvent<HTMLElement>): void;
  blur(event: FocusEvent<HTMLElement>): void;
  key(id: string, event: KeyboardEvent<HTMLElement>): void;
}

export const TileActionsContext = createContext<TileActions | null>(null);

export function ItemTile({ id, data }: NodeProps<TileNode>) {
  const actions = use(TileActionsContext)!;
  const item = getItem(data.item);
  const className = ['tile', data.lit && 'lit', data.held && 'held', data.fresh && 'fresh'].filter(Boolean).join(' ');

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={`${item.name}, from ${item.source}`}
        onPointerEnter={(e) => actions.enter(id, e)}
        onPointerLeave={actions.leave}
        onPointerDown={(e) => actions.press(id, e)}
        onLostPointerCapture={(e) => actions.release(id, e)}
        onFocus={(e) => actions.focus(id, e)}
        onBlur={actions.blur}
        onKeyDown={(e) => actions.key(id, e)}
      >
        <img src={iconUrl(item)} alt="" draggable={false} />
      </button>
      {/* React Flow only draws a link between two connection points, so each tile has a hidden pair. */}
      <Handle type="source" position={Position.Right} className="connection-point" />
      <Handle type="target" position={Position.Left} className="connection-point" />
    </>
  );
}
