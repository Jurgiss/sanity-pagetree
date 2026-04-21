import type { ReactNode } from 'react';

export const metadata = {
  title: 'rgx-sanity-pagetree',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
