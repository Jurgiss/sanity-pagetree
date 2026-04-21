import { definePageType } from '@q42/sanity-plugin-page-tree';
import { defineField, defineType } from 'sanity';
import { pageTreeConfig } from '../page-tree.config';
import { withHiddenParent } from './with-hidden-parent';

const base = defineType({
  name: 'demoArticle',
  type: 'document',
  title: '[Demo] Article',
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'summary', type: 'text', rows: 3 }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }] }),
  ],
});

export const demoArticleType = withHiddenParent(definePageType(base, pageTreeConfig));
