import type { DocumentDefinition } from 'sanity';
import { asPageTreeNode } from './schema';
import { getAllPages, getPageById, getPageByPath, resolvePaths } from './tree';
import type { AsPageTreeNodeOptions, PageTreeConfig, PageTreeInstance } from './types';

function validateConfig(config: PageTreeConfig): void {
  if (!config.rootTypes?.length) {
    throw new Error('[page-tree] config.rootTypes must be a non-empty array');
  }
  if (!config.pageTypes?.length) {
    throw new Error('[page-tree] config.pageTypes must be a non-empty array');
  }
  for (const t of config.rootTypes) {
    if (!config.pageTypes.includes(t)) {
      throw new Error(
        `[page-tree] config.rootTypes entry "${t}" must be included in config.pageTypes`,
      );
    }
  }
  if (!config.titleFieldName) {
    throw new Error('[page-tree] config.titleFieldName is required');
  }
  if (config.allowedParents) {
    for (const [child, parents] of Object.entries(config.allowedParents)) {
      if (!config.pageTypes.includes(child)) {
        throw new Error(
          `[page-tree] allowedParents key "${child}" is not in pageTypes`,
        );
      }
      if (config.rootTypes.includes(child)) {
        throw new Error(
          `[page-tree] allowedParents["${child}"] is set, but "${child}" is a root type and cannot have a parent`,
        );
      }
      for (const p of parents) {
        if (!config.pageTypes.includes(p)) {
          throw new Error(
            `[page-tree] allowedParents["${child}"] references unknown type "${p}"`,
          );
        }
      }
    }
  }
}

export function createPageTree(config: PageTreeConfig): PageTreeInstance {
  validateConfig(config);
  return {
    config,
    asPageTreeNode: <T extends DocumentDefinition>(
      base: T,
      opts?: AsPageTreeNodeOptions,
    ) => asPageTreeNode(config, base, opts),
    resolvePaths,
    getAllPages: client => getAllPages(client, config),
    getPageByPath: (client, path) => getPageByPath(client, config, path),
    getPageById: (client, id) => getPageById(client, config, id),
  };
}
