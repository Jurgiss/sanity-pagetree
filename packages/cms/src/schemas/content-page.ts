import { DocumentTextIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'contentPage',
  type: 'document',
  title: 'Content Page',
  icon: DocumentTextIcon,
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

export const contentPageType = pageTree.asPageTreeNode(base);
