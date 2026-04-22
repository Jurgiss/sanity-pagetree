import type { SanityClient } from '@sanity/client';
import type { PageSummary, PageTreeConfig, PageWithPath } from './types';

const QUERY = `*[_type in $types]{_id, _type, title, slug, parent, ancestors}`;

function normalizeDrafts(docs: PageSummary[]): PageSummary[] {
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

export function resolvePaths(rawDocs: PageSummary[]): PageWithPath[] {
  const docs = normalizeDrafts(rawDocs);
  const byId = new Map(docs.map(d => [d._id, d]));
  return docs.map(d => ({ ...d, path: buildPath(d, byId) }));
}

function buildPath(doc: PageSummary, byId: Map<string, PageSummary>): string {
  if (!doc.parent?._ref) return '/';
  const segments: string[] = [];
  const ancestorIds = (doc.ancestors ?? []).map(a => a._ref);
  for (const id of ancestorIds) {
    const ancestor = byId.get(id);
    if (!ancestor) return '/__orphan__/' + doc._id;
    if (!ancestor.parent?._ref) continue;
    const seg = ancestor.slug?.current;
    if (!seg) return '/__missing-slug__/' + ancestor._id;
    segments.push(seg);
  }
  const ownSeg = doc.slug?.current;
  if (!ownSeg) return '/__missing-slug__/' + doc._id;
  segments.push(ownSeg);
  return '/' + segments.join('/');
}

export async function getAllPages(
  client: SanityClient,
  config: PageTreeConfig,
): Promise<PageWithPath[]> {
  const docs = await client.fetch<PageSummary[]>(QUERY, { types: config.pageTypes });
  return resolvePaths(docs);
}

export async function getPageByPath(
  client: SanityClient,
  config: PageTreeConfig,
  path: string,
): Promise<PageWithPath | null> {
  const all = await getAllPages(client, config);
  const normalized = path === '' ? '/' : path.startsWith('/') ? path : '/' + path;
  return all.find(p => p.path === normalized) ?? null;
}

export async function getPageById(
  client: SanityClient,
  config: PageTreeConfig,
  id: string,
): Promise<PageWithPath | null> {
  const all = await getAllPages(client, config);
  const baseId = id.replace(/^drafts\./, '');
  return all.find(p => p._id === baseId) ?? null;
}
