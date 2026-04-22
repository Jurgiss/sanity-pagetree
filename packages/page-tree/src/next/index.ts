import { cache } from 'react';
import type { SanityClient } from '@sanity/client';
import { getAllPages, getPageById, getPageByPath } from '../tree';
import type { PageTreeConfig, PageWithPath } from '../types';

export type NextPageTree = {
  config: PageTreeConfig;
  getAllPages: () => Promise<PageWithPath[]>;
  getPageByPath: (path: string) => Promise<PageWithPath | null>;
  getPageById: (id: string) => Promise<PageWithPath | null>;
};

export function createNextPageTree(
  config: PageTreeConfig,
  client: SanityClient,
): NextPageTree {
  const all = cache(() => getAllPages(client, config));
  return {
    config,
    getAllPages: all,
    getPageByPath: cache(async (path: string) => {
      const normalized = path === '' ? '/' : path.startsWith('/') ? path : '/' + path;
      const pages = await all();
      return pages.find(p => p.path === normalized) ?? null;
    }),
    getPageById: cache((id: string) => getPageById(client, config, id)),
  };
}
