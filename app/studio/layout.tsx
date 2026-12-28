import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Studio',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
