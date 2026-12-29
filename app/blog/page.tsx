import type { Metadata } from 'next';
import BlogListClient from '@/components/BlogListClient';
import { getPublicNews } from '@/lib/public-content';
import { SITE_URL, SITE_IMAGE } from '@/lib/site';

export const revalidate = 60;
const title = 'Berita dan Artikel Pondok Matan Darussalam';
const description = 'Kabar kegiatan santri, pendidikan kader, dan artikel Pondok Matan Darussalam di Bintoro, Demak.';
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: SITE_URL + '/blog' },
  openGraph: { title, description, url: SITE_URL + '/blog', images: [SITE_IMAGE] },
  twitter: { card: 'summary_large_image', title, description, images: [SITE_IMAGE] },
};
export default async function BlogPage() {
  const data = await getPublicNews();
  return <BlogListClient newsList={data} />;
}
