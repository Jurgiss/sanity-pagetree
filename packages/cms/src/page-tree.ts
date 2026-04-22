import { createPageTree } from '@pkg/page-tree';

export const pageTree = createPageTree({
  rootTypes: ['homePage'],
  pageTypes: ['homePage', 'contentPage', 'demoArticle', 'demoLanding', 'demoGallery'],
  titleFieldName: 'title',
  allowedParents: {
    demoLanding: ['homePage'],
    demoGallery: ['contentPage', 'demoLanding'],
  },
});
