# rgx-sanity-pagetree

Sanity Studio + Next.js monorepo where all content lives in a single endless-depth tree
(Sitecore / Umbraco shape). Tree behaviour is provided by an internal workspace package
(`packages/page-tree`) — no external page-tree plugin.

## Layout

```
apps/studio          Sanity Studio v5
apps/web             Next.js 15 App Router frontend
packages/cms         Shared schemas + pageTree config
packages/page-tree   Self-contained tree module (schema wrapper, Studio UI, Next readers)
```

## Prerequisites

- Node 20 (see `.nvmrc`)
- A Sanity project. Run `npx sanity init --env .env` inside `apps/studio` the first time
  to create one, then ensure `projectId` / `dataset` are picked up by the apps via env.

## Install

```sh
npm install
npm run dev:studio   # http://localhost:3333
npm run dev:web      # http://localhost:3000
```

## How the tree works

Every page type opts in via composition:

```ts
// packages/cms/src/schemas/content-page.ts
import { defineType, defineField } from 'sanity';
import { pageTree } from '../page-tree';

const base = defineType({
  name: 'contentPage',
  type: 'document',
  fields: [defineField({ name: 'title', type: 'string' })],
});

export const contentPageType = pageTree.asPageTreeNode(base);
```

`asPageTreeNode` injects three hidden/read-only fields: `parent` (reference), `slug`
(URL segment, unique among siblings), and `ancestors` (denormalized chain of refs).
These are populated by the tree UI on Insert / Move.

Root types pass `{ isRoot: true }` and get none of these. Multiple root types and multiple root documents are allowed — each root lives at `/`. When you have more than one root (e.g. per-market or per-site), the Next resolver's `getPageByPath("/")` returns the first match; the catch-all route is responsible for picking the right root (typically by hostname).

URLs are computed at read time from each doc's `ancestors` + own `slug`. Renaming a slug
is O(1) in writes; moving a subtree writes once per descendant to rebuild `ancestors`.

## Where the feature lives

One place. To rip it out:

1. `rm -rf packages/page-tree`
2. Delete `packages/cms/src/page-tree.ts` and the `pageTree.asPageTreeNode(...)` call in
   each schema file (they revert to normal `defineType` exports).
3. Remove the `createPageTreeStudio` import + two lines in `apps/studio/sanity.config.ts`.
4. Delete `apps/web/src/lib/page-tree.ts` and replace the catch-all route's resolver with
   a direct GROQ query.
5. Remove `@pkg/page-tree` from the three `package.json`s.
