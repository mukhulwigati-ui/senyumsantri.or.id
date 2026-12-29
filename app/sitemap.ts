import type { MetadataRoute } from 'next';
import { getPublicSitemapItems } from '@/lib/public-content';
import { siteUrl, safeDate, publicSlug } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ['/', '/program', '/blog', '/tentang-kami', '/kontak', '/bantuan', '/kebijakan-privasi', '/syarat-ketentuan', '/peta-situs', '/kalkulator'];
  const routes: MetadataRoute.Sitemap = paths.map(path => ({ url: siteUrl(path) }));
  // CMS failure is retried as an error instead of silently replacing a good sitemap.
  const { programs, articles } = await getPublicSitemapItems();
  for (const [prefix, rows] of [['campaign', programs], ['blog', articles]] as const) {
    for (const row of rows) {
      const slug = publicSlug(row.slug);
      if (!slug) continue;
      const lastModified = safeDate(row.updatedAt) || ('publishedAt' in row ? safeDate(row.publishedAt) : undefined);
      routes.push({ url: siteUrl('/' + prefix + '/' + encodeURIComponent(slug)), ...(lastModified ? { lastModified } : {}) });
    }
  }
  return Array.from(new Map(routes.map(route => [route.url,route])).values());
}
