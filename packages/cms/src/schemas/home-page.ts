import { definePageType } from '@q42/sanity-plugin-page-tree';
import { defineField, defineType } from 'sanity';
import { pageTreeConfig } from '../page-tree.config';

const base = defineType({
  name: 'homePage',
  type: 'document',
  title: 'Home Page',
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

export const homePageType = definePageType(base, pageTreeConfig, { isRoot: true });
