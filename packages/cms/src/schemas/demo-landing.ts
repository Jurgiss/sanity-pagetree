import { RocketIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'demoLanding',
  type: 'document',
  title: '[Demo] Landing Page',
  icon: RocketIcon,
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'hero', type: 'string', title: 'Hero headline' }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }] }),
  ],
});

export const demoLandingType = pageTree.asPageTreeNode(base);
