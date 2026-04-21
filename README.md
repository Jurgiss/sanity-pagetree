# rgx-sanity-pagetree

Sanity Studio + Next.js monorepo where all content lives in a single endless-depth tree
(Sitecore / Umbraco shape). Built on [`@q42/sanity-plugin-page-tree`](https://github.com/Q42/sanity-plugin-page-tree)
with a custom right-click context menu layer.

## Layout

```
apps/studio     Sanity Studio v5
apps/web        Next.js 15 App Router frontend
packages/cms    Shared schemas + pageTreeConfig
```

## Prerequisites

- Node 20 (see `.nvmrc`)
- A Sanity project. Run `npx sanity init` inside `apps/studio` the first time to create
  one, then copy the generated `projectId` / `dataset` into a root `.env` copied from
  `.env.example`.

## Install

```sh
npm install --legacy-peer-deps
```

`--legacy-peer-deps` is needed because `@q42/sanity-plugin-page-tree@2.0.0` declares
`sanity: ^3 || ^4` as a peer dep, but we pin `sanity@^5`. The plugin works on v5 in
practice — see upstream [issue #82](https://github.com/Q42/sanity-plugin-page-tree/issues/82).
The root `overrides` field forces nested installs to align on our versions.

## Develop

```sh
npm run dev:studio   # http://localhost:3333
npm run dev:web      # http://localhost:3000
```

## How the tree works

- Every non-root page schema wraps `definePageType()` which auto-injects a `parent`
  reference and a `slug` field.
- Root is `homePage` with `isRoot: true` (no parent / slug).
- The `parent` field is hidden in the editor (`withHiddenParent`); it's populated
  automatically when a page is created from the tree's "Insert child" action.
- Studio lists the pages as a real tree instead of a flat list. Right-click a node
  to get a context menu; the only V1 action is `Insert child → <Type>`. Allowed child
  types are filtered by `pageTreeConfig.allowedParents`.
- Slug defaults to the page's title (set `titleFieldName: 'title'` in the config) but is
  always editable per node. The URL for a page is its ancestors' slugs concatenated, e.g.
  a `contentPage` with slug `team` under `about-us` resolves at `/about-us/team`.
- The web frontend uses a single catch-all `[[...slug]]` route calling
  `createNextPageTreeClient().getPageMetadataByUrl(path)` to resolve a URL to a document id.
