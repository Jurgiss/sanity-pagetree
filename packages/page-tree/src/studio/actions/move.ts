import type { SanityClient, Transaction } from '@sanity/client';
import type { PageTreeConfig, PageSummary } from '../../types';
import { collectDescendantIds, type TreeNode } from '../tree-utils';

type Node = { _id: string; _type: string; ancestors?: Array<{ _ref: string }> };

async function fetchExistingIds(
  client: SanityClient,
  baseIds: string[],
): Promise<Array<{ _id: string; _type: string; ancestors?: Array<{ _ref: string }> }>> {
  const draftIds = baseIds.map(id => 'drafts.' + id);
  return client.fetch<Node[]>(
    `*[_id in $ids]{_id, _type, ancestors}`,
    { ids: [...baseIds, ...draftIds] },
  );
}

export async function move(
  client: SanityClient,
  opts: {
    config: PageTreeConfig;
    movedId: string;
    newParent: { _id: string; _type: string; ancestors?: Array<{ _ref: string }> };
    tree: TreeNode[];
  },
): Promise<void> {
  const { movedId, newParent, tree } = opts;

  const descendantIds = collectDescendantIds(tree, movedId);
  const affectedBaseIds = [movedId, ...descendantIds];
  const existing = await fetchExistingIds(client, affectedBaseIds);

  const newMovedAncestors = [
    ...(newParent.ancestors ?? []),
    { _type: 'reference' as const, _ref: newParent._id },
  ];

  // Build a map of current ancestors for each base id from the in-memory tree
  // so we can compute each descendant's new ancestor chain without extra fetches.
  const ancestorsByBaseId = new Map<string, Array<{ _ref: string }>>();
  const fill = (node: TreeNode) => {
    ancestorsByBaseId.set(node._id, node.ancestors ?? []);
    node.children.forEach(fill);
  };
  tree.forEach(fill);

  const oldMovedAncestors = ancestorsByBaseId.get(movedId) ?? [];
  const oldMovedAncestorIds = oldMovedAncestors.map(a => a._ref);

  const tx: Transaction = client.transaction();
  for (const doc of existing) {
    const baseId = doc._id.replace(/^drafts\./, '');
    if (baseId === movedId) {
      tx.patch(doc._id, p =>
        p.set({
          parent: {
            _type: 'reference',
            _ref: newParent._id,
            _weak: true,
            _strengthenOnPublish: { type: newParent._type },
          },
          ancestors: newMovedAncestors,
        }),
      );
      continue;
    }
    // Descendant: replace the moved-doc's old ancestor prefix with the new one.
    const current = ancestorsByBaseId.get(baseId) ?? [];
    const suffix = current.slice(oldMovedAncestorIds.length + 1); // +1 for moved itself
    const rebuilt = [
      ...newMovedAncestors,
      { _type: 'reference' as const, _ref: movedId },
      ...suffix.map(a => ({ _type: 'reference' as const, _ref: a._ref })),
    ];
    tx.patch(doc._id, p => p.set({ ancestors: rebuilt }));
  }

  await tx.commit();
}

export function canMoveTo(opts: {
  config: PageTreeConfig;
  tree: TreeNode[];
  movedId: string;
  movedType: string;
  candidate: PageSummary;
}): boolean {
  const { config, tree, movedId, movedType, candidate } = opts;
  if (candidate._id === movedId) return false;
  const allowed = config.allowedParents?.[movedType];
  if (allowed && !allowed.includes(candidate._type)) return false;

  // Reject descendants of movedId
  const descendants = new Set(collectDescendantIds(tree, movedId));
  if (descendants.has(candidate._id)) return false;

  return true;
}
