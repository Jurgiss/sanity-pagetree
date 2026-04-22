import type { PluginOptions } from 'sanity';
import type { StructureResolver } from 'sanity/structure';
import type { PageTreeConfig } from '../types';
import { createPaneComponent } from './pane';
import { pageTreePlugin } from './plugin';

export type PageTreeStudio = {
  plugin: PluginOptions;
  structure: StructureResolver;
};

type RootDoc = { _id: string; _type: string; title?: string };

export function createPageTreeStudio(config: PageTreeConfig): PageTreeStudio {
  const Pane = createPaneComponent(config);

  const structure: StructureResolver = async (S, context) => {
    const client = context.getClient({ apiVersion: '2025-01-01' });
    const raw = await client.fetch<RootDoc[]>(
      `*[_type in $types && !defined(parent)]{ _id, _type, "title": coalesce(${config.titleFieldName}, "Untitled") }`,
      { types: config.rootTypes },
    );
    const roots = dedupeDrafts(raw);

    const rootItems = roots.map(r =>
      S.documentListItem()
        .id(r._id)
        .schemaType(r._type)
        .child(
          S.component(Pane)
            .id(`tree-${r._id}`)
            .options({ rootId: r._id })
            .child((docId, ctx) => {
              const type = ctx.params?.type;
              if (typeof type !== 'string') {
                throw new Error(`Missing "type" parameter for document "${docId}"`);
              }
              return S.document().documentId(docId).schemaType(type);
            }),
        ),
    );

    return S.list()
      .title('Content')
      .items([
        ...S.documentTypeListItems(),
        S.divider(),
        ...rootItems,
      ]);
  };

  return {
    plugin: pageTreePlugin(config),
    structure,
  };
}

function dedupeDrafts(docs: RootDoc[]): RootDoc[] {
  const byPublishedId = new Map<string, RootDoc>();
  for (const doc of docs) {
    const publishedId = doc._id.startsWith('drafts.') ? doc._id.slice(7) : doc._id;
    const existing = byPublishedId.get(publishedId);
    if (!existing || existing._id.startsWith('drafts.')) {
      byPublishedId.set(publishedId, { ...doc, _id: publishedId });
    }
  }
  return Array.from(byPublishedId.values());
}

export { createPaneComponent } from './pane';
export { pageTreePlugin } from './plugin';
