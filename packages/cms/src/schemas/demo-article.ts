import { DocumentTextIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'demoArticle',
  type: 'document',
  title: '[Demo] Article',
  icon: DocumentTextIcon,
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'summary', type: 'text', rows: 3 }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }] }),
  ],
});

export const demoArticleType = pageTree.asPageTreeNode(base);
