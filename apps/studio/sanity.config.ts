import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from '@cms/core/schemas';
import { pageTree } from '@cms/core/page-tree';
import { createPageTreeStudio } from '@pkg/page-tree/studio';

const projectId =
  process.env.SANITY_PROJECT_ID ??
  process.env.SANITY_STUDIO_PROJECT_ID ??
  'replace-me';
const dataset =
  process.env.SANITY_DATASET ??
  process.env.SANITY_STUDIO_DATASET ??
  'production';

const studio = createPageTreeStudio(pageTree.config);

export default defineConfig({
  name: 'default',
  title: 'rgx-sanity-pagetree',
  projectId,
  dataset,
  plugins: [structureTool({ structure: studio.structure }), studio.plugin, visionTool()],
  schema: { types: schemaTypes },
});
