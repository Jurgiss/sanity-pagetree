import type { PageSummary } from '../types';

export type TreeNode = PageSummary & { children: TreeNode[]; depth: number };

export function normalizeDrafts(docs: PageSummary[]): PageSummary[] {
  const byBaseId = new Map<string, PageSummary>();
  for (const d of docs) {
    const baseId = d._id.replace(/^drafts\./, '');
    const existing = byBaseId.get(baseId);
    if (!existing || !d._id.startsWith('drafts.')) {
      byBaseId.set(baseId, { ...d, _id: baseId });
    }
  }
  return [...byBaseId.values()];
}

export function buildTree(rawDocs: PageSummary[]): TreeNode[] {
  const docs = normalizeDrafts(rawDocs);
  const nodes = new Map<string, TreeNode>(
    docs.map(d => [d._id, { ...d, children: [], depth: 0 }]),
  );
  const roots: TreeNode[] = [];
  for (const node of nodes.values()) {
    const parentId = node.parent?._ref;
    if (parentId && nodes.has(parentId)) {
      nodes.get(parentId)!.children.push(node);
    } else if (!parentId) {
      roots.push(node);
    }
  }
  const sortByTitle = (a: TreeNode, b: TreeNode) =>
    (a.title ?? '').localeCompare(b.title ?? '', undefined, { sensitivity: 'base' });
  const setDepth = (n: TreeNode, depth: number) => {
    n.depth = depth;
    n.children.sort(sortByTitle);
    n.children.forEach(c => setDepth(c, depth + 1));
  };
  roots.sort(sortByTitle);
  roots.forEach(r => setDepth(r, 0));
  return roots;
}

export function flattenVisible(
  tree: TreeNode[],
  expanded: Set<string>,
): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (n: TreeNode) => {
    out.push(n);
    if (expanded.has(n._id)) n.children.forEach(walk);
  };
  tree.forEach(walk);
  return out;
}

export function collectDescendantIds(tree: TreeNode[], rootId: string): string[] {
  const target = findNode(tree, rootId);
  if (!target) return [];
  const out: string[] = [];
  const walk = (n: TreeNode) => {
    for (const c of n.children) {
      out.push(c._id);
      walk(c);
    }
  };
  walk(target);
  return out;
}

export function findNode(tree: TreeNode[], id: string): TreeNode | null {
  for (const n of tree) {
    if (n._id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return null;
}
