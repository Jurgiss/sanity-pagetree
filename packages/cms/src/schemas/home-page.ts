import { HomeIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'homePage',
  type: 'document',
  title: 'Home Page',
  icon: HomeIcon,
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

export const homePageType = pageTree.asPageTreeNode(base, { isRoot: true });
