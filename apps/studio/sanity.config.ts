import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from '@cms/core/schemas';
import { structure } from './src/desk-structure';

const projectId =
  process.env.SANITY_PROJECT_ID ??
  process.env.SANITY_STUDIO_PROJECT_ID ??
  'replace-me';
const dataset =
  process.env.SANITY_DATASET ??
  process.env.SANITY_STUDIO_DATASET ??
  'production';

export default defineConfig({
  name: 'default',
  title: 'rgx-sanity-pagetree',
  projectId,
  dataset,
  plugins: [structureTool({ structure }), visionTool()],
  schema: { types: schemaTypes },
});
