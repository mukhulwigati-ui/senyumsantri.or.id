import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Status pembayaran',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
