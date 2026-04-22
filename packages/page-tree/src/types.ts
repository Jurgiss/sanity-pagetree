import type { SanityClient } from '@sanity/client';
import type { DocumentDefinition } from 'sanity';

export type PageTreeConfig = {
  /** Schema types that may sit at the root of the tree (no parent, no slug). Multiple roots are allowed. */
  rootTypes: string[];
  /** All schema types that participate in the tree, including every root type. */
  pageTypes: string[];
  /** Field on each page type that the slug is sourced from. */
  titleFieldName: string;
  /** Per-child-type list of allowed parent types. Omitted types accept any parent. */
  allowedParents?: Record<string, string[]>;
};

export type PageSummary = {
  _id: string;
  _type: string;
  title?: string;
  slug?: { current?: string };
  parent?: { _ref: string } | null;
  ancestors?: Array<{ _ref: string }>;
};

export type PageWithPath = PageSummary & { path: string };

export type AsPageTreeNodeOptions = {
  /** When true, the schema becomes the root — no parent / slug / ancestors are added. */
  isRoot?: boolean;
};

export type PageTreeInstance = {
  config: PageTreeConfig;
  asPageTreeNode<T extends DocumentDefinition>(
    base: T,
    opts?: AsPageTreeNodeOptions,
  ): T;
  resolvePaths(docs: PageSummary[]): PageWithPath[];
  getAllPages(client: SanityClient): Promise<PageWithPath[]>;
  getPageByPath(client: SanityClient, path: string): Promise<PageWithPath | null>;
  getPageById(client: SanityClient, id: string): Promise<PageWithPath | null>;
};
