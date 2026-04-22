import { ImagesIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'demoGallery',
  type: 'document',
  title: '[Demo] Gallery',
  icon: ImagesIcon,
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'images',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
  ],
});

export const demoGalleryType = pageTree.asPageTreeNode(base);
