import type { SanityClient } from '@sanity/client';
import { collectDescendantIds, type TreeNode } from '../tree-utils';

export async function deleteSubtree(
  client: SanityClient,
  opts: { rootId: string; tree: TreeNode[] },
): Promise<void> {
  const { rootId, tree } = opts;
  const descendantIds = collectDescendantIds(tree, rootId);
  const baseIds = [...descendantIds, rootId]; // delete leaves first, root last
  const existing = await client.fetch<string[]>(
    `*[_id in $ids]._id`,
    { ids: [...baseIds, ...baseIds.map(id => 'drafts.' + id)] },
  );
  // Sort so drafts/published for each base id are grouped, leaves before ancestors.
  const order = new Map(baseIds.map((id, i) => [id, i]));
  const sorted = [...existing].sort((a, b) => {
    const ai = order.get(a.replace(/^drafts\./, '')) ?? 0;
    const bi = order.get(b.replace(/^drafts\./, '')) ?? 0;
    return ai - bi;
  });
  const tx = client.transaction();
  for (const id of sorted) tx.delete(id);
  await tx.commit();
}
