import { AddIcon, ChevronRightIcon } from '@sanity/icons';
import {
  Box,
  Button,
  Card,
  Dialog,
  Flex,
  Menu,
  MenuButton,
  MenuItem,
  Spinner,
  Stack,
  Text,
} from '@sanity/ui';
import { uuid } from '@sanity/uuid';
import { createElement, useCallback, useMemo, useState } from 'react';
import { useSchema } from 'sanity';
import { useRouter } from 'sanity/router';
import { usePaneRouter } from 'sanity/structure';
import type { PageTreeConfig } from '../types';
import { deleteSubtree } from './actions/delete-subtree';
import { move } from './actions/move';
import { ContextMenu, type ContextMenuPos } from './context-menu';
import { usePages } from './hooks/use-pages';
import { MoveDialog } from './move-dialog';
import { buildTree, findNode, flattenVisible, type TreeNode } from './tree-utils';

type ConfirmState =
  | { kind: 'delete'; node: TreeNode }
  | { kind: 'delete-subtree'; node: TreeNode; count: number };

type PaneOptions = { rootId?: string };

/** Props injected by Sanity when rendering this as an `S.component(...)` pane. */
type PaneProps = { options?: PaneOptions };

export function createPaneComponent(config: PageTreeConfig) {
  function PageTreePane(props: PaneProps) {
    const rootId = props.options?.rootId;
    const { client, docs, loading } = usePages(config);
    const router = useRouter();
    const { routerPanesState, groupIndex } = usePaneRouter();
    const schema = useSchema();

    const openEdit = useCallback(
      (id: string, type: string) => {
        if (rootId === undefined) {
          router.navigateIntent('edit', { id, type });
          return;
        }
        const nextPanes = [
          ...routerPanesState.slice(0, groupIndex + 1),
          [{ id, params: { type }, payload: undefined }],
        ];
        router.navigate({ panes: nextPanes });
      },
      [router, routerPanesState, groupIndex, rootId],
    );
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
    const [menu, setMenu] = useState<ContextMenuPos | null>(null);
    const [pending, setPending] = useState(false);
    const [moveTarget, setMoveTarget] = useState<TreeNode | null>(null);
    const [confirm, setConfirm] = useState<ConfirmState | null>(null);

    const fullTree = useMemo(() => buildTree(docs), [docs]);
    const viewTree = useMemo<TreeNode[]>(() => {
      if (!rootId) return fullTree;
      const node = findNode(fullTree, rootId);
      return node ? [node] : [];
    }, [fullTree, rootId]);
    const flat = useMemo(
      () => flattenVisible(viewTree, expanded),
      [viewTree, expanded],
    );
    const hasAnyRoot = fullTree.length > 0;
    const isRootedView = rootId !== undefined;

    const insertChild = useCallback(
      async (parent: TreeNode, childType: string) => {
        if (pending) return;
        setMenu(null);
        setPending(true);
        try {
          const id = uuid();
          const ancestors = [
            ...(parent.ancestors ?? []).map(a => ({ _type: 'reference' as const, _ref: a._ref })),
            { _type: 'reference' as const, _ref: parent._id },
          ];
          await client.create({
            _id: `drafts.${id}`,
            _type: childType,
            parent: {
              _type: 'reference',
              _ref: parent._id,
              _weak: true,
              _strengthenOnPublish: { type: parent._type },
            },
            ancestors,
          });
          setExpanded(prev => new Set(prev).add(parent._id));
          openEdit(id, childType);
        } finally {
          setPending(false);
        }
      },
      [client, openEdit, pending],
    );

    const createRoot = useCallback(
      async (rootType: string) => {
        if (pending) return;
        setPending(true);
        try {
          const id = uuid();
          await client.create({ _id: `drafts.${id}`, _type: rootType });
          router.navigateIntent('edit', { id, type: rootType });
        } finally {
          setPending(false);
        }
      },
      [client, router, pending],
    );

    const doMove = useCallback(
      async (target: TreeNode) => {
        if (!moveTarget || pending) return;
        setPending(true);
        try {
          await move(client, {
            config,
            movedId: moveTarget._id,
            newParent: {
              _id: target._id,
              _type: target._type,
              ancestors: target.ancestors,
            },
            tree: fullTree,
          });
          setMoveTarget(null);
        } finally {
          setPending(false);
        }
      },
      [client, moveTarget, fullTree, pending],
    );

    const doDelete = useCallback(
      async (node: TreeNode) => {
        if (pending) return;
        setPending(true);
        try {
          await client.delete(node._id);
          await client.delete(`drafts.${node._id}`).catch(() => {});
          setConfirm(null);
        } finally {
          setPending(false);
        }
      },
      [client, pending],
    );

    const doDeleteSubtree = useCallback(
      async (node: TreeNode) => {
        if (pending) return;
        setPending(true);
        try {
          await deleteSubtree(client, { rootId: node._id, tree: fullTree });
          setConfirm(null);
        } finally {
          setPending(false);
        }
      },
      [client, fullTree, pending],
    );

    if (loading) {
      return (
        <Flex align="center" justify="center" padding={5}>
          <Spinner />
        </Flex>
      );
    }

    // Rooted view: a specific root's subtree. Shown when drilled in from the
    // "Page trees" structure list. No Add-root UI here — roots are created
    // via the standard Sanity document-type lists in the primary sidebar.
    if (isRootedView && viewTree.length === 0) {
      return (
        <Flex align="center" justify="center" padding={5}>
          <Text muted>Root not found — it may have been deleted.</Text>
        </Flex>
      );
    }

    const rootTypeTitles = (): Array<{ type: string; title: string }> =>
      config.rootTypes.map(type => ({
        type,
        title: schema.get(type)?.title ?? type,
      }));

    // Standalone mode (no rootId): show empty-state + add-root affordances.
    if (!isRootedView && !hasAnyRoot) {
      const roots = rootTypeTitles();
      return (
        <Flex direction="column" align="center" justify="center" padding={5} gap={3}>
          <Text muted>No pages yet.</Text>
          <Flex gap={2} wrap="wrap" justify="center">
            {roots.map(({ type, title }) => (
              <Button
                key={type}
                text={pending ? 'Creating…' : `Create ${title}`}
                icon={AddIcon}
                tone="primary"
                disabled={pending}
                onClick={() => createRoot(type)}
              />
            ))}
          </Flex>
        </Flex>
      );
    }

    const addRootHeader = !isRootedView && (() => {
      const roots = rootTypeTitles();
      return roots.length === 1 ? (
        <Button
          text="Add root"
          icon={AddIcon}
          mode="ghost"
          disabled={pending}
          onClick={() => createRoot(roots[0]!.type)}
        />
      ) : (
        <MenuButton
          id="page-tree-add-root"
          button={<Button text="Add root" icon={AddIcon} mode="ghost" disabled={pending} />}
          menu={
            <Menu>
              {roots.map(({ type, title }) => (
                <MenuItem key={type} text={title} onClick={() => createRoot(type)} />
              ))}
            </Menu>
          }
          popover={{ placement: 'bottom-start' }}
        />
      );
    })();

    const rootedHeader = isRootedView && viewTree[0] && (
      <Flex padding={3} paddingBottom={2} align="center">
        <Text size={2} weight="semibold">
          {viewTree[0].title?.trim() || <em>Untitled</em>}
        </Text>
      </Flex>
    );

    return (
      <>
        {addRootHeader && (
          <Flex padding={3} paddingBottom={0} justify="flex-end">
            {addRootHeader}
          </Flex>
        )}
        {rootedHeader}
        <Stack
          padding={3}
          space={1}
          style={{
            opacity: pending ? 0.6 : 1,
            pointerEvents: pending ? 'none' : undefined,
          }}
        >
          {flat.map(node => {
            const hasChildren = node.children.length > 0;
            const isOpen = expanded.has(node._id);
            const visualDepth = isRootedView ? node.depth : node.depth;
            return (
              <Card
                key={node._id}
                padding={2}
                radius={2}
                tone="default"
                style={{ marginLeft: visualDepth * 16, cursor: 'pointer' }}
                onClick={() => openEdit(node._id, node._type)}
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
                  {(() => {
                    const typeDef = schema.get(node._type);
                    const icon = typeDef?.icon;
                    return icon ? (
                      <Text size={1} muted>
                        {createElement(icon)}
                      </Text>
                    ) : null;
                  })()}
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
        </Stack>

        {menu && (
          <ContextMenu
            config={config}
            menu={menu}
            onClose={() => setMenu(null)}
            onInsertChild={insertChild}
            onEdit={n => {
              openEdit(n._id, n._type);
              setMenu(null);
            }}
            onMove={n => {
              setMenu(null);
              setMoveTarget(n);
            }}
            onDelete={n => {
              setMenu(null);
              setConfirm({ kind: 'delete', node: n });
            }}
            onDeleteSubtree={(n, count) => {
              setMenu(null);
              setConfirm({ kind: 'delete-subtree', node: n, count });
            }}
          />
        )}

        {moveTarget && (
          <MoveDialog
            config={config}
            tree={fullTree}
            moved={moveTarget}
            onCancel={() => setMoveTarget(null)}
            onConfirm={doMove}
            pending={pending}
          />
        )}

        {confirm && (
          <Dialog
            id="page-tree-confirm"
            header={
              confirm.kind === 'delete-subtree'
                ? `Delete ${confirm.count + 1} items`
                : 'Delete page'
            }
            onClose={() => setConfirm(null)}
            width={1}
            footer={
              <Flex padding={3} justify="flex-end" gap={2}>
                <Button
                  text="Cancel"
                  mode="ghost"
                  onClick={() => setConfirm(null)}
                  disabled={pending}
                />
                <Button
                  text={pending ? 'Deleting…' : 'Delete'}
                  tone="critical"
                  disabled={pending}
                  onClick={() =>
                    confirm.kind === 'delete-subtree'
                      ? doDeleteSubtree(confirm.node)
                      : doDelete(confirm.node)
                  }
                />
              </Flex>
            }
          >
            <Box padding={4}>
              <Text>
                {confirm.kind === 'delete-subtree'
                  ? `Delete "${confirm.node.title ?? 'Untitled'}" and all ${confirm.count} descendants. This cannot be undone.`
                  : `Delete "${confirm.node.title ?? 'Untitled'}"?`}
              </Text>
            </Box>
          </Dialog>
        )}
      </>
    );
  }

  return PageTreePane;
}
