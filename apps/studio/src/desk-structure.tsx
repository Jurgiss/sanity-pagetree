import type { StructureResolver } from 'sanity/structure';
import { PageTreePane } from './components/page-tree';

export const structure: StructureResolver = S =>
  S.component(PageTreePane).title('Pages').id('pages');
