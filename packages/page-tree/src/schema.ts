import { defineField, type DocumentDefinition, type FieldDefinition } from 'sanity';
import type { AsPageTreeNodeOptions, PageTreeConfig } from './types';
import { siblingSlugUnique } from './validators';

export function asPageTreeNode<T extends DocumentDefinition>(
  config: PageTreeConfig,
  base: T,
  opts: AsPageTreeNodeOptions = {},
): T {
  if (opts.isRoot) return base;

  const parentTargets = config.pageTypes.map(type => ({ type }));

  const parentField = defineField({
    name: 'parent',
    type: 'reference',
    title: 'Parent',
    to: parentTargets,
    hidden: true,
    readOnly: true,
    validation: rule => rule.required(),
  }) as FieldDefinition;

  const slugField = defineField({
    name: 'slug',
    type: 'slug',
    title: 'URL segment',
    options: {
      source: config.titleFieldName,
      isUnique: siblingSlugUnique(config),
    },
    validation: rule => rule.required(),
  }) as FieldDefinition;

  const ancestorsField = defineField({
    name: 'ancestors',
    type: 'array',
    title: 'Ancestors',
    of: [{ type: 'reference', to: config.pageTypes.map(type => ({ type })) }],
    hidden: true,
    readOnly: true,
  }) as FieldDefinition;

  return {
    ...base,
    fields: [parentField, slugField, ancestorsField, ...base.fields],
  };
}
