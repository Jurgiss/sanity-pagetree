import { Box, Button, Card, Dialog, Flex, Stack, Text } from '@sanity/ui';
import { useMemo, useState } from 'react';
import type { PageTreeConfig } from '../types';
import { canMoveTo } from './actions/move';
import type { TreeNode } from './tree-utils';

type Props = {
  config: PageTreeConfig;
  tree: TreeNode[];
  moved: TreeNode;
  onCancel: () => void;
  onConfirm: (target: TreeNode) => void;
  pending: boolean;
};

export function MoveDialog({ config, tree, moved, onCancel, onConfirm, pending }: Props) {
  const [selected, setSelected] = useState<TreeNode | null>(null);

  const flat = useMemo(() => {
    const out: TreeNode[] = [];
    const walk = (n: TreeNode) => {
      out.push(n);
      n.children.forEach(walk);
    };
    tree.forEach(walk);
    return out;
  }, [tree]);

  const currentParentId = moved.parent?._ref ?? null;

  return (
    <Dialog
      id="page-tree-move"
      header={`Move "${moved.title ?? 'Untitled'}"`}
      onClose={onCancel}
      width={1}
      footer={
        <Flex padding={3} justify="flex-end" gap={2}>
          <Button text="Cancel" mode="ghost" onClick={onCancel} disabled={pending} />
          <Button
            text={pending ? 'Moving…' : 'Move here'}
            tone="primary"
            disabled={!selected || pending}
            onClick={() => selected && onConfirm(selected)}
          />
        </Flex>
      }
    >
      <Box padding={3}>
        <Stack space={2}>
          <Text size={1} muted>
            Select a new parent. Descendants of "{moved.title ?? 'Untitled'}" and
            incompatible types are hidden.
          </Text>
          <Stack space={1}>
            {flat.map(node => {
              const eligible = canMoveTo({
                config,
                tree,
                movedId: moved._id,
                movedType: moved._type,
                candidate: node,
              });
              const isCurrent = node._id === currentParentId;
              const isSelected = selected?._id === node._id;
              if (!eligible) return null;
              return (
                <Card
                  key={node._id}
                  padding={2}
                  radius={2}
                  tone={isSelected ? 'primary' : 'default'}
                  style={{
                    marginLeft: node.depth * 16,
                    cursor: 'pointer',
                    opacity: isCurrent ? 0.5 : 1,
                  }}
                  onClick={() => !isCurrent && setSelected(node)}
                >
                  <Flex gap={2} align="center">
                    <Text weight={node.depth === 0 ? 'semibold' : 'regular'}>
                      {node.title?.trim() || <em>Untitled</em>}
                    </Text>
                    {isCurrent && (
                      <Text size={1} muted>
                        (current parent)
                      </Text>
                    )}
                  </Flex>
                </Card>
              );
            })}
          </Stack>
        </Stack>
      </Box>
    </Dialog>
  );
}
