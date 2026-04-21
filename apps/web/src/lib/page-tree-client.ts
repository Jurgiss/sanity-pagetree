import { createNextPageTreeClient } from '@q42/sanity-plugin-page-tree/next';
import { pageTreeConfig } from '@cms/core/page-tree.config';
import { sanityClient } from './sanity';

export const pageTreeClient = createNextPageTreeClient({
  config: pageTreeConfig,
  client: sanityClient,
});
