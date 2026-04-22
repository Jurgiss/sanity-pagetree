import { createNextPageTree } from '@pkg/page-tree/next';
import { pageTree } from '@cms/core/page-tree';
import { sanityClient } from './sanity';

export const webPageTree = createNextPageTree(pageTree.config, sanityClient);
