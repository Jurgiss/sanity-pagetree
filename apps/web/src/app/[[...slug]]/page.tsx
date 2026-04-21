import { notFound } from 'next/navigation';
import { pageTreeClient } from '../../lib/page-tree-client';
import { sanityClient } from '../../lib/sanity';
import { PageRenderer } from '../../components/page-renderer';

type Params = { slug?: string[] };

export async function generateStaticParams(): Promise<Params[]> {
  const all = await pageTreeClient.getAllPageMetadata();
  return all.map(meta => ({
    slug: meta.path.replace(/^\//, '').split('/').filter(Boolean),
  }));
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug = [] } = await params;
  const path = '/' + slug.join('/');

  const meta = await pageTreeClient.getPageMetadataByPath(path);
  if (!meta) notFound();

  const doc = await sanityClient.fetch<Record<string, unknown> | null>(
    `*[_id == $id][0]`,
    { id: meta._id },
  );
  if (!doc) notFound();

  return <PageRenderer doc={doc as Parameters<typeof PageRenderer>[0]['doc']} />;
}
