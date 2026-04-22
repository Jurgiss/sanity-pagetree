# @pkg/page-tree

Sanity tree module. Pages render at `/ancestor/parent/slug`.

## Setup

```ts
// packages/cms/src/page-tree.ts — the one config site
export const pageTree = createPageTree({
  rootTypes: ['homePage'],
  pageTypes: ['homePage', 'contentPage'],
  titleFieldName: 'title',
  allowedParents: { contentPage: ['homePage'] },
});
```

Schemas opt in:

```ts
pageTree.asPageTreeNode(base)                     // non-root
pageTree.asPageTreeNode(base, { isRoot: true })   // root — no parent/slug/ancestors
```

Studio: spread `createPageTreeStudio(pageTree.config)` — `{ plugin, structure }` — into `defineConfig`.

Next: `createNextPageTree(pageTree.config, client)` → `getPageByPath`, `getAllPages` (`cache()`-wrapped).

## Watch out

- Move rewrites `ancestors` on every descendant — one write per node.
- Slugs are unique per parent, via async GROQ validator.
- Structure runs once at Studio boot. Sidebar root titles are live; adding a new root *type* needs a reload.
- Multi-root: every root lives at `/`. The Next catch-all picks one by hostname.
