import type { PageTreeConfig } from '@q42/sanity-plugin-page-tree';

export const pageTreeConfig: PageTreeConfig = {
  rootSchemaType: 'homePage',
  pageSchemaTypes: [
    'homePage',
    'contentPage',
    'demoArticle',
    'demoLanding',
    'demoGallery',
  ],
  titleFieldName: 'title',
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  allowedParents: {
    // demoLanding can only live directly under the home page
    demoLanding: ['homePage'],
    // demoGallery can only live inside a contentPage or a demoLanding
    demoGallery: ['contentPage', 'demoLanding'],
    // contentPage and demoArticle — no restriction, can nest anywhere
  },
};
