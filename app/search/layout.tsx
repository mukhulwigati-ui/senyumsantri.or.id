import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pencarian',
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
