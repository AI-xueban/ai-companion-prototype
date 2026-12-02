import React, { useEffect, useId, useMemo, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Point } from './bookLearningGraph';
import { buildStageTrace, flattenStageTrace, type StageTraceIndex, type StageTraceNode } from './stagePointTrace';
import { PointLearningCard, pointColors } from './PointLearningCard';
import type { PointKnowledgeDetails } from './pointKnowledgeDetails';
import { pointStatusLabels } from '../../services/bookKnowledgeProgress';
import { getPrototypePointHealth } from './prototypePointHealth';
import { getPointMistakeWeights, selectPointMistakes } from '../../services/knowledgePointMistakes';
import type { MistakeItem } from '../../types';
import './knowledgeTracePage.css';

type Props = {
  origin: Point; selected: Point | null; onSelect: (point: Point | null) => void; subject: string;
  index: StageTraceIndex;
  context: string; commonTypes: Record<string, string[]>; mistakes: MistakeItem[];
  demoWeights?: Readonly<Record<string, number>>;
  pointDetails?: Record<string, PointKnowledgeDetails>;
  healthOverrides?: Record<string, ReturnType<typeof getPrototypePointHealth>>;
  onBack: () => void; onLearn: (point: Point) => void; onCorrect: (point: Point) => void;
};
const ROW_HEIGHT = 132;
const TOP = 14;
type DisplayNode = { point: Point; trace?: StageTraceNode; children: DisplayNode[] };

function layoutTrace(origin: Point, route: StageTraceNode[], recommendations: ReadonlyMap<string, 'actual' | 'demo'>) {
  const childTree = (node: StageTraceNode): DisplayNode => ({ point: node.point, trace: node, children: node.children.map(childTree) });
  const previousTree = (index: number): DisplayNode[] => {
    const node = route[index];
    return node ? [{ point: node.point, trace: node, children: [...previousTree(index + 1), ...node.children.map(childTree)] }] : [];
  };
  const root: DisplayNode = { point: origin, children: route[0]?.relation === 'previous' ? previousTree(0) : route.map(childTree) };
  const widths = new Map<DisplayNode, number>();
  const measure = (node: DisplayNode): number => {
    const width = Math.max(1, node.children.reduce((sum, child) => sum + measure(child), 0));
    widths.set(node, width);
    return width;
  };
  const columns = measure(root);
  const nodes: { node: DisplayNode; x: number; y: number; width: number }[] = [];
  const edges: { id: string; x1: number; y1: number; x2: number; y2: number; previous: boolean }[] = [];
  const place = (node: DisplayNode, left: number, depth: number, source?: (typeof nodes)[number]) => {
    const width = widths.get(node)!;
    const placed = { node, x: (left + width / 2) / columns * 100, y: TOP + depth * ROW_HEIGHT, width: width / columns * 100 };
    nodes.push(placed);
    if (source) {
      const startBelowLabel = recommendations.has(source.node.point.id) ? 108 : 86;
      edges.push({ id: node.point.id, x1: source.x, y1: source.y + startBelowLabel, x2: placed.x, y2: placed.y - 5, previous: node.trace?.relation === 'previous' });
    }
    let offset = left;
    for (const child of node.children) { place(child, offset, depth + 1, placed); offset += widths.get(child)!; }
  };
  place(root, 0, 0);
  return { nodes, edges, columns, height: Math.max(...nodes.map(node => node.y)) + 102 };
}

function getRecommendedTracePoint(nodes: StageTraceNode[], weightFor: (id: string) => number | undefined) {
  let recommended: StageTraceNode | undefined;
  let highestWeight = 0;
  for (const node of nodes) {
    const weight = weightFor(node.point.id) ?? 0;
    if (node.boundary || weight - highestWeight <= 1e-9) continue;
    recommended = node;
    highestWeight = weight;
  }
  return recommended;
}

export function KnowledgeTracePage(props: Props) {
  const healthFor = (id: string) => props.healthOverrides?.[id] ?? getPrototypePointHealth(props.context, id);
  const route = useMemo(() => buildStageTrace(props.index, props.origin.id, id =>
    (props.healthOverrides?.[id] ?? getPrototypePointHealth(props.context, id)).status),
  [props.index, props.origin.id, props.context, props.healthOverrides]);
  const nodes = flattenStageTrace(route);
  const weights = useMemo(() => getPointMistakeWeights(props.mistakes, props.subject, props.index), [props.mistakes, props.subject, props.index]);
  // Each list represents the visible direct children of one parent. The top-level previous chain is separate.
  const childGroups = nodes.map(node => node.children);
  if (route[0]?.relation === 'child') childGroups.unshift(route);
  const recommendations = new Map<string, 'actual' | 'demo'>();
  for (const siblings of childGroups) {
    if (siblings.length < 2) continue;
    const fromMistakes = getRecommendedTracePoint(siblings, id => weights.get(id));
    if (fromMistakes) {
      recommendations.set(fromMistakes.point.id, 'actual');
    } else if (props.demoWeights) {
      const demo = getRecommendedTracePoint(siblings, id => props.demoWeights?.[id]);
      if (demo) recommendations.set(demo.point.id, 'demo');
    }
  }
  const recommendedNode = nodes.find(node => recommendations.has(node.point.id));
  const selected = nodes.find(node => node.point.id === props.selected?.id) ?? recommendedNode ?? route[0];
  const selectionId = selected?.point.id;
  const origin = props.index[props.origin.id] ?? props.origin;
  const layout = layoutTrace(origin, route, recommendations);
  const markerId = useId().replace(/[^\w-]/g, '');
  const selectedButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!selectionId) return;
    selectedButton.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectionId]);
  const health = selected ? healthFor(selected.point.id) : undefined;
  const pending = selected ? selectPointMistakes(props.mistakes, props.subject, selected.point.name, selected.point.id) : [];
  return <section className="bkl-trace-page" aria-label="查漏补缺">
    <header className="bkl-trace-header"><button onClick={props.onBack} aria-label="返回知识图谱"><ArrowLeft size={20} /></button><h1>查漏补缺</h1></header>
    <main className="trace-workspace">
      {selected && health && <aside className="trace-detail-pane" aria-label="已选溯源知识点">
        <PointLearningCard point={selected.point} health={health} commonTypes={props.commonTypes[selected.point.id]}
          details={props.pointDetails?.[selected.point.id]} onLearn={() => props.onLearn(selected.point)}
          correction={pending.length ? { count: pending.length, onClick: () => props.onCorrect(selected.point) } : undefined} />
      </aside>}
      <div className="trace-path-scroll" role="region" aria-label="知识点溯源图谱">
        <div className="trace-graph" style={{ minWidth: layout.columns * 88, height: layout.height }}>
          <svg className="trace-edges" aria-hidden="true" focusable="false">
            <defs><marker id={markerId} viewBox="0 0 8 8" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8 Z" /></marker></defs>
            {layout.edges.map(edge => <line key={edge.id} className={edge.previous ? 'is-previous' : undefined} x1={edge.x1 + '%'} y1={edge.y1} x2={edge.x2 + '%'} y2={edge.y2} markerEnd={'url(#' + markerId + ')'} />)}
          </svg>
          {layout.nodes.map(({ node, x, y, width }) => {
            const active = node.point.id === selected?.point.id;
            const recommendation = recommendations.get(node.point.id);
            const status = healthFor(node.point.id).status;
            const statusLabel = pointStatusLabels[status];
            const sameNameChild = node.trace?.relation === 'child' && node.point.name === origin.name;
            const style = { left: x + '%', top: y, width: 'min(' + width + '%, 160px)' };
            const content = <>
              <span className="trace-gem-shell" aria-hidden="true"><i className="trace-gem" style={{ background: pointColors[status] }} /></span>
              <strong>{node.point.name}</strong>
              {recommendation && <span className="trace-node-recommend" title={recommendation === 'demo' ? '演示权重' : undefined}>推荐学习</span>}
            </>;
            return node.trace ? <button key={node.point.id} data-point-id={node.point.id}
              className={'trace-node' + (active ? ' is-selected' : '') + (node.trace.boundary ? ' is-boundary' : '')}
              style={style} ref={active ? selectedButton : undefined} aria-pressed={active}
              aria-label={node.point.name + (sameNameChild ? '，下级知识点' : '') + '，' + statusLabel + (recommendation ? '，推荐学习' : '')}
              onClick={() => props.onSelect(node.point)}>{content}</button>
              : <div key={node.point.id} className="trace-node trace-origin" style={style} role="group" aria-label={`当前学习，${node.point.name}，${statusLabel}`}>{content}</div>;
          })}
        </div>
        {!route.length && <div className="trace-empty">当前没有可继续溯源的知识点</div>}
      </div>
    </main>
  </section>;
}
