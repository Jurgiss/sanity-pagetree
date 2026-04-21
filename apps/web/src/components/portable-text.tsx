import { PortableText, type PortableTextBlock } from '@portabletext/react';

export function Body({ value }: { value?: PortableTextBlock[] }) {
  if (!value?.length) return null;
  return <PortableText value={value} />;
}
