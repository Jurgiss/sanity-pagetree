import { definePageType } from '@q42/sanity-plugin-page-tree';
import { defineField, defineType } from 'sanity';
import { pageTreeConfig } from '../page-tree.config';
import { withHiddenParent } from './with-hidden-parent';

const base = defineType({
  name: 'contentPage',
  type: 'document',
  title: 'Content Page',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: rule => rule.required(),
    }),
    defineField({
      name: 'body',
      type: 'array',
      of: [{ type: 'block' }],
    }),
  ],
});

export const contentPageType = withHiddenParent(definePageType(base, pageTreeConfig));
