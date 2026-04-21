import { AddIcon, ChevronRightIcon, EditIcon } from '@sanity/icons';
import {
  Box,
  Button,
  Card,
  Flex,
  Menu,
  MenuDivider,
  MenuGroup,
  MenuItem,
  Spinner,
  Stack,
  Text,
  useClickOutsideEvent,
} from '@sanity/ui';
import { uuid } from '@sanity/uuid';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useClient, useSchema } from 'sanity';
import { useRouter } from 'sanity/router';
import { pageTreeConfig } from '@cms/core/page-tree.config';

type PageDoc = {
  _id: string;
  _type: string;
  title?: string;
  slug?: { current?: string };
  parent?: { _ref: string } | null;
};

type TreeNode = PageDoc & { children: TreeNode[]; depth: number };

function normalizeDrafts(docs: PageDoc[]): PageDoc[] {
  const byBaseId = new Map<string, PageDoc>();
  for (const d of docs) {
    const baseId = d._id.replace(/^drafts\./, '');
    const existing = byBaseId.get(baseId);
    if (!existing || !d._id.startsWith('drafts.')) {
      byBaseId.set(baseId, { ...d, _id: baseId });
    }
  }
  return [...byBaseId.values()];
}

function buildTree(rawDocs: PageDoc[]): TreeNode[] {
  const docs = normalizeDrafts(rawDocs);
  const nodes = new Map<string, TreeNode>(
    docs.map(d => [d._id, { ...d, children: [], depth: 0 }]),
  );
  const roots: TreeNode[] = [];
  for (const node of nodes.values()) {
    const parentId = node.parent?._ref;
    if (parentId && nodes.has(parentId)) {
      nodes.get(parentId)!.children.push(node);
    } else if (!parentId) {
      roots.push(node);
    }
  }
  const setDepth = (n: TreeNode, depth: number) => {
    n.depth = depth;
    n.children.sort((a, b) =>
      (a.title ?? '').localeCompare(b.title ?? '', undefined, { sensitivity: 'base' }),
    );
    n.children.forEach(c => setDepth(c, depth + 1));
  };
  roots.sort((a, b) =>
    (a.title ?? '').localeCompare(b.title ?? '', undefined, { sensitivity: 'base' }),
  );
  roots.forEach(r => setDepth(r, 0));
  return roots;
}

function flatten(tree: TreeNode[], expanded: Set<string>): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (n: TreeNode) => {
    out.push(n);
    if (expanded.has(n._id)) n.children.forEach(walk);
  };
  tree.forEach(walk);
  return out;
}

export function PageTreePane() {
  const client = useClient({ apiVersion: '2025-01-01' });
  const router = useRouter();
  const schema = useSchema();
  const [docs, setDocs] = useState<PageDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [menu, setMenu] = useState<{ x: number; y: number; node: TreeNode } | null>(null);
  const [pending, setPending] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const query = `*[_type in $types]{_id, _type, title, slug, parent}`;
    const params = { types: pageTreeConfig.pageSchemaTypes };

    let cancelled = false;
    client.fetch<PageDoc[]>(query, params).then(initial => {
      if (!cancelled) {
        setDocs(initial);
        setLoading(false);
      }
    });

    const sub = client
      .listen(query, params, { includeResult: true, visibility: 'query' })
      .subscribe(event => {
        if (event.type !== 'mutation') return;
        const id = event.documentId;
        const result = event.result as PageDoc | undefined;
        setDocs(prev => {
          const next = prev.filter(d => d._id !== id);
          if (event.transition !== 'disappear' && result) next.push(result);
          return next;
        });
      });

    return () => {
      cancelled = true;
      sub.unsubscribe();
    };
  }, [client]);

  const tree = useMemo(() => buildTree(docs), [docs]);
  const flat = useMemo(() => flatten(tree, expanded), [tree, expanded]);
  const hasRoot = tree.some(n => n._type === pageTreeConfig.rootSchemaType);

  const allowedChildTypes = useCallback((node: TreeNode): string[] => {
    return pageTreeConfig.pageSchemaTypes.filter(type => {
      if (type === pageTreeConfig.rootSchemaType) return false;
      const allowed = pageTreeConfig.allowedParents?.[type];
      return !allowed || allowed.includes(node._type);
    });
  }, []);

  const insertChild = useCallback(
    async (parent: TreeNode, childType: string) => {
      if (pending) return;
      setMenu(null);
      setPending(true);
      try {
        const id = uuid();
        await client.create({
          _id: `drafts.${id}`,
          _type: childType,
          parent: {
            _type: 'reference',
            _ref: parent._id,
            _weak: true,
            _strengthenOnPublish: { type: parent._type },
          },
        });
        setExpanded(prev => new Set(prev).add(parent._id));
        router.navigateIntent('edit', { id, type: childType });
      } finally {
        setPending(false);
      }
    },
    [client, router, pending],
  );

  const createRoot = useCallback(async () => {
    if (pending) return;
    setPending(true);
    try {
      const id = uuid();
      await client.create({ _id: `drafts.${id}`, _type: pageTreeConfig.rootSchemaType });
      router.navigateIntent('edit', { id, type: pageTreeConfig.rootSchemaType });
    } finally {
      setPending(false);
    }
  }, [client, router, pending]);

  useClickOutsideEvent(() => setMenu(null), () => [menuRef.current]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading) {
    return (
      <Flex align="center" justify="center" padding={5}>
        <Spinner />
      </Flex>
    );
  }

  if (!hasRoot) {
    return (
      <Flex direction="column" align="center" justify="center" padding={5} gap={3}>
        <Text muted>No root page exists yet.</Text>
        <Button
          text={pending ? 'Creating…' : 'Create home page'}
          icon={AddIcon}
          tone="primary"
          disabled={pending}
          onClick={createRoot}
        />
      </Flex>
    );
  }

  return (
    <Stack padding={3} space={1} style={{ opacity: pending ? 0.6 : 1, pointerEvents: pending ? 'none' : undefined }}>
      {flat.map(node => {
        const hasChildren = node.children.length > 0;
        const isOpen = expanded.has(node._id);
        return (
          <Card
            key={node._id}
            padding={2}
            radius={2}
            tone="default"
            style={{ marginLeft: node.depth * 16, cursor: 'pointer' }}
            onClick={() =>
              router.navigateIntent('edit', { id: node._id, type: node._type })
            }
            onContextMenu={e => {
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, node });
            }}
          >
            <Flex align="center" gap={2}>
              <Box
                onClick={e => {
                  e.stopPropagation();
                  if (!hasChildren) return;
                  setExpanded(prev => {
                    const next = new Set(prev);
                    if (next.has(node._id)) next.delete(node._id);
                    else next.add(node._id);
                    return next;
                  });
                }}
                style={{
                  width: 16,
                  height: 16,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  visibility: hasChildren ? 'visible' : 'hidden',
                  transform: isOpen ? 'rotate(90deg)' : 'none',
                  transition: 'transform 0.1s',
                }}
              >
                <ChevronRightIcon />
              </Box>
              <Text weight={node.depth === 0 ? 'semibold' : 'regular'}>
                {node.title?.trim() || <em>Untitled</em>}
              </Text>
              {node.slug?.current && (
                <Text size={1} muted>
                  /{node.slug.current}
                </Text>
              )}
            </Flex>
          </Card>
        );
      })}

      {menu && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: menu.x,
            top: menu.y,
            zIndex: 1000,
          }}
        >
          <Card radius={2} shadow={3}>
            <Menu>
              {allowedChildTypes(menu.node).length === 0 ? (
                <MenuItem icon={AddIcon} text="Insert child" disabled />
              ) : (
                <MenuGroup
                  icon={AddIcon}
                  text="Insert child"
                  popover={{
                    placement: 'right-start',
                    fallbackPlacements: ['right', 'left-start', 'left'],
                  }}
                >
                  {allowedChildTypes(menu.node).map(type => {
                    const typeDef = schema.get(type);
                    return (
                      <MenuItem
                        key={type}
                        text={typeDef?.title ?? type}
                        onClick={() => insertChild(menu.node, type)}
                      />
                    );
                  })}
                </MenuGroup>
              )}
              <MenuDivider />
              <MenuItem
                icon={EditIcon}
                text="Edit"
                onClick={() => {
                  router.navigateIntent('edit', {
                    id: menu.node._id,
                    type: menu.node._type,
                  });
                  setMenu(null);
                }}
              />
            </Menu>
          </Card>
        </div>
      )}
    </Stack>
  );
}
