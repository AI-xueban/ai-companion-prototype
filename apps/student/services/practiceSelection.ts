import type { SelfTestTreeNode } from '../data/juniorSyncAssessment';
export const MAX_MANUAL_POINTS = 20;
export interface PracticeSelection { leaves: Set<string>; catalogs: Set<string> }
const leavesOf = (node: SelfTestTreeNode): string[] => node.children?.length ? node.children.flatMap(leavesOf) : [node.id];
export function selectionSummary(tree: SelfTestTreeNode[], selection: PracticeSelection) {
  const nodes = new Map<string, SelfTestTreeNode>();
  const walk = (node: SelfTestTreeNode) => { nodes.set(node.id, node); node.children?.forEach(walk); };
  tree.forEach(walk);
  const active = [...selection.catalogs].filter(id => nodes.has(id) && leavesOf(nodes.get(id)!).some(leaf => selection.leaves.has(leaf)));
  const contains = (parent: SelfTestTreeNode, id: string): boolean => Boolean(parent.children?.some(child => child.id === id || contains(child, id)));
  const catalogs = active.filter(id => !active.some(other => other !== id && contains(nodes.get(other)!, id)));
  const inherited = new Set(active.flatMap(id => leavesOf(nodes.get(id)!)));
  const manual = new Set([...selection.leaves].filter(id => !inherited.has(id)).map(id => nodes.get(id)?.kind === 'knowledge' ? id.split('::').pop()! : id));
  return { manualCount: manual.size, catalogCount: catalogs.length, text: '已选 ' + [catalogs.length ? catalogs.length + ' 个章节' : '', manual.size ? manual.size + ' 个知识点' : ''].filter(Boolean).join(' · ') };
}
export function togglePracticeSelection(tree: SelfTestTreeNode[], selection: PracticeSelection, node: SelfTestTreeNode) {
  const leaves = new Set(selection.leaves), catalogs = new Set(selection.catalogs);
  const ids = leavesOf(node), remove = ids.every(id => leaves.has(id));
  ids.forEach(id => remove ? leaves.delete(id) : leaves.add(id));
  if (node.kind !== 'knowledge') { if (remove) catalogs.delete(node.id); else catalogs.add(node.id); }
  const prune = (item: SelfTestTreeNode) => { if (catalogs.has(item.id) && !leavesOf(item).some(id => leaves.has(id))) catalogs.delete(item.id); item.children?.forEach(prune); };
  tree.forEach(prune);
  // Keep chapter provenance for a partially deselected chapter; never charge its inherited points.
  const proposed = { leaves, catalogs };
  if (selectionSummary(tree, proposed).manualCount > MAX_MANUAL_POINTS && !remove) return { selection, blocked: true };
  return { selection: proposed, blocked: false };
}
