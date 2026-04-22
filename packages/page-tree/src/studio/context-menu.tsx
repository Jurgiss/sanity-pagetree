import { AddIcon, EditIcon, TransferIcon, TrashIcon } from '@sanity/icons';
import {
  Card,
  Menu,
  MenuDivider,
  MenuGroup,
  MenuItem,
  useClickOutsideEvent,
} from '@sanity/ui';
import { useEffect, useRef } from 'react';
import { useSchema } from 'sanity';
import type { PageTreeConfig } from '../types';
import type { TreeNode } from './tree-utils';

export type ContextMenuPos = { x: number; y: number; node: TreeNode };

type Props = {
  config: PageTreeConfig;
  menu: ContextMenuPos;
  onClose: () => void;
  onInsertChild: (node: TreeNode, childType: string) => void;
  onEdit: (node: TreeNode) => void;
  onMove: (node: TreeNode) => void;
  onDelete: (node: TreeNode) => void;
  onDeleteSubtree: (node: TreeNode, descendantCount: number) => void;
};

export function ContextMenu({
  config,
  menu,
  onClose,
  onInsertChild,
  onEdit,
  onMove,
  onDelete,
  onDeleteSubtree,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const schema = useSchema();

  useClickOutsideEvent(onClose, () => [ref.current]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { node } = menu;
  const childTypes = allowedChildTypes(config, node);
  const descendantCount = countDescendants(node);
  const isRoot = !node.parent?._ref;

  return (
    <div
      ref={ref}
      style={{ position: 'fixed', left: menu.x, top: menu.y, zIndex: 1000 }}
    >
      <Card radius={2} shadow={3}>
        <Menu>
          {childTypes.length === 0 ? (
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
              {childTypes.map(type => {
                const typeDef = schema.get(type);
                return (
                  <MenuItem
                    key={type}
                    text={typeDef?.title ?? type}
                    onClick={() => onInsertChild(node, type)}
                  />
                );
              })}
            </MenuGroup>
          )}
          <MenuDivider />
          <MenuItem icon={EditIcon} text="Edit" onClick={() => onEdit(node)} />
          {!isRoot && (
            <MenuItem icon={TransferIcon} text="Move to…" onClick={() => onMove(node)} />
          )}
          <MenuDivider />
          {descendantCount === 0 ? (
            <MenuItem
              icon={TrashIcon}
              text="Delete"
              tone="critical"
              disabled={isRoot}
              onClick={() => onDelete(node)}
            />
          ) : (
            <>
              <MenuItem
                icon={TrashIcon}
                text="Delete"
                tone="critical"
                disabled
                title={`Delete or move ${descendantCount} descendant${descendantCount === 1 ? '' : 's'} first`}
              />
              {!isRoot && (
                <MenuItem
                  icon={TrashIcon}
                  text={`Delete subtree (${descendantCount + 1} items)`}
                  tone="critical"
                  onClick={() => onDeleteSubtree(node, descendantCount)}
                />
              )}
            </>
          )}
        </Menu>
      </Card>
    </div>
  );
}

function allowedChildTypes(config: PageTreeConfig, node: TreeNode): string[] {
  return config.pageTypes.filter(type => {
    if (config.rootTypes.includes(type)) return false;
    const allowed = config.allowedParents?.[type];
    return !allowed || allowed.includes(node._type);
  });
}

function countDescendants(node: TreeNode): number {
  let n = 0;
  const walk = (x: TreeNode) => {
    for (const c of x.children) {
      n += 1;
      walk(c);
    }
  };
  walk(node);
  return n;
}
