import type { SlugValidationContext } from 'sanity';
import type { PageTreeConfig } from './types';

export function siblingSlugUnique(config: PageTreeConfig) {
  return async (slug: string, context: SlugValidationContext): Promise<boolean> => {
    const { document, getClient } = context;
    if (!document || !slug) return true;
    const parentId =
      (document as { parent?: { _ref?: string } | null }).parent?._ref ?? null;
    if (!parentId) return true;

    const client = getClient({ apiVersion: '2025-01-01' });
    const baseId = document._id.replace(/^drafts\./, '');
    const count = await client.fetch<number>(
      `count(*[_type in $types && parent._ref == $parentId && slug.current == $slug && !(_id in [$own, $ownDraft])])`,
      {
        types: config.pageTypes,
        parentId,
        slug,
        own: baseId,
        ownDraft: `drafts.${baseId}`,
      },
    );
    return count === 0;
  };
}
