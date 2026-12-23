import { useInternalNode, type Edge, type EdgeProps } from '@xyflow/react';
import { routeLink } from './geometry';

export type LinkEdge = Edge<{ lit: boolean; fresh: boolean }, 'link'>;

export function ItemLink({ source, target, data }: EdgeProps<LinkEdge>) {
  const from = useInternalNode(source);
  const to = useInternalNode(target);
  if (!from || !to) return null;

  const { line, arrow } = routeLink(from.position, to.position);
  const state = `${data?.lit ? ' lit' : ''}${data?.fresh ? ' fresh' : ''}`;
  return (
    <>
      <path className={`link-line${state}`} d={line} pathLength={1} />
      <path className={`link-arrow${state}`} d={arrow} />
    </>
  );
}
