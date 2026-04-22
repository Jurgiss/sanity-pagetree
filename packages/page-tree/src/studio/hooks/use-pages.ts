import { useEffect, useState } from 'react';
import { useClient } from 'sanity';
import type { PageSummary, PageTreeConfig } from '../../types';

export function usePages(config: PageTreeConfig) {
  const client = useClient({ apiVersion: '2025-01-01' });
  const [docs, setDocs] = useState<PageSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const query = `*[_type in $types]{_id, _type, title, slug, parent, ancestors}`;
    const params = { types: config.pageTypes };

    let cancelled = false;
    client.fetch<PageSummary[]>(query, params).then(initial => {
      if (!cancelled) {
        setDocs(initial);
        setLoading(false);
      }
    });

    const sub = client
      .listen(query, params, { includeResult: true, visibility: 'query' })
      .subscribe(event => {
        if (event.type !== 'mutation') return;
        const id = event.documentId;
        const result = event.result as PageSummary | undefined;
        setDocs(prev => {
          const next = prev.filter(d => d._id !== id);
          if (event.transition !== 'disappear' && result) next.push(result);
          return next;
        });
      });

    return () => {
      cancelled = true;
      sub.unsubscribe();
    };
  }, [client, config.pageTypes]);

  return { client, docs, loading };
}
