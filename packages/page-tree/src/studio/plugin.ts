import { definePlugin } from 'sanity';
import type { PageTreeConfig } from '../types';
import { buildDocumentActions } from './actions/document-actions';

export function pageTreePlugin(config: PageTreeConfig) {
  return definePlugin({
    name: 'page-tree',
    document: {
      actions: buildDocumentActions(config),
    },
  })();
}
