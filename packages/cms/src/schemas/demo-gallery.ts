import { definePageType } from '@q42/sanity-plugin-page-tree';
import { defineField, defineType } from 'sanity';
import { pageTreeConfig } from '../page-tree.config';
import { withHiddenParent } from './with-hidden-parent';

const base = defineType({
  name: 'demoGallery',
  type: 'document',
  title: '[Demo] Gallery',
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'images',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
  ],
});

export const demoGalleryType = withHiddenParent(definePageType(base, pageTreeConfig));
