import type { DocumentDefinition } from 'sanity';

type PageTypeLike = Omit<DocumentDefinition, 'fields'> & {
  fields: DocumentDefinition['fields'];
};

export function withHiddenParent<T extends PageTypeLike>(wrapped: T): T {
  return {
    ...wrapped,
    fields: wrapped.fields.map(field =>
      field.name === 'parent' ? { ...field, hidden: true } : field,
    ),
  };
}
