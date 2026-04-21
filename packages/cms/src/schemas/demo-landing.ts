import { definePageType } from '@q42/sanity-plugin-page-tree';
import { defineField, defineType } from 'sanity';
import { pageTreeConfig } from '../page-tree.config';
import { withHiddenParent } from './with-hidden-parent';

const base = defineType({
  name: 'demoLanding',
  type: 'document',
  title: '[Demo] Landing Page',
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'hero', type: 'string', title: 'Hero headline' }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }] }),
  ],
});

export const demoLandingType = withHiddenParent(definePageType(base, pageTreeConfig));
