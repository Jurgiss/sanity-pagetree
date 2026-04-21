import type { PortableTextBlock } from '@portabletext/react';
import { Body } from './portable-text';

type PageDoc = {
  _id: string;
  _type: string;
  title?: string;
  body?: PortableTextBlock[];
};

export function PageRenderer({ doc }: { doc: PageDoc }) {
  switch (doc._type) {
    case 'homePage':
      return <HomePage doc={doc} />;
    case 'contentPage':
      return <ContentPage doc={doc} />;
    default:
      return <GenericPage doc={doc} />;
  }
}

function HomePage({ doc }: { doc: PageDoc }) {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{doc.title ?? 'Home'}</h1>
      <Body value={doc.body} />
    </main>
  );
}

function ContentPage({ doc }: { doc: PageDoc }) {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{doc.title}</h1>
      <Body value={doc.body} />
    </main>
  );
}

function GenericPage({ doc }: { doc: PageDoc }) {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{doc.title}</h1>
      <p>
        <em>Unknown page type: {doc._type}</em>
      </p>
      <Body value={doc.body} />
    </main>
  );
}
