import { useEffect, useState } from 'react';
import {
  useClient,
  type DocumentActionComponent,
  type DocumentActionDescription,
  type DocumentActionProps,
} from 'sanity';
import type { PageTreeConfig } from '../../types';

/**
 * Wraps the built-in Delete action so it is disabled when the page has children.
 * Prevents dangling parent references regardless of whether the user triggers
 * delete from the page-tree context menu, the doc editor action bar, or a shortcut.
 */
export function makeGatedDeleteAction(
  config: PageTreeConfig,
  DefaultDelete: DocumentActionComponent,
): DocumentActionComponent {
  const Gated: DocumentActionComponent = (props: DocumentActionProps) => {
    const base = DefaultDelete(props) as DocumentActionDescription | null;
    const client = useClient({ apiVersion: '2025-01-01' });
    const [childCount, setChildCount] = useState<number | null>(null);
    const baseId = props.id.replace(/^drafts\./, '');
    const isPageType = config.pageTypes.includes(props.type);

    useEffect(() => {
      if (!isPageType) return;
      let cancelled = false;
      client
        .fetch<number>(
          `count(*[_type in $types && parent._ref == $id && !(_id in path("drafts.**"))])`,
          { types: config.pageTypes, id: baseId },
        )
        .then(n => {
          if (!cancelled) setChildCount(n);
        });
      return () => {
        cancelled = true;
      };
    }, [client, baseId, isPageType]);

    if (!isPageType || !base) return base;
    if (childCount === null) return { ...base, disabled: true };
    if (childCount > 0) {
      return {
        ...base,
        disabled: true,
        title: `Delete or move ${childCount} descendant${childCount === 1 ? '' : 's'} first`,
      };
    }
    return base;
  };
  Gated.action = DefaultDelete.action;
  return Gated;
}

export function buildDocumentActions(config: PageTreeConfig) {
  return (
    prev: DocumentActionComponent[],
    context: { schemaType: string },
  ): DocumentActionComponent[] => {
    if (!config.pageTypes.includes(context.schemaType)) return prev;
    return prev.map(action => {
      if (action.action === 'delete') return makeGatedDeleteAction(config, action);
      return action;
    });
  };
}
