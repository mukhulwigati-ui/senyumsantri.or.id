import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BlogDetailClient from '@/components/BlogDetailClient';
import { getArticle } from '@/lib/public-content';
import { siteUrl, SITE_NAME, SITE_URL, publicImage, textExcerpt, safeDate, jsonLd } from '@/lib/site';

type Props = { params: Promise<{slug: string}> };
export const revalidate = 60;
async function articleFor(params: Props['params']) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article || !article.title?.trim() || !article.slug) notFound();
  return article;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await articleFor(params);
  const url = siteUrl('/blog/' + encodeURIComponent(article.slug));
  const description = textExcerpt(article.content) || 'Baca artikel dan informasi terbaru Pondok Matan Darussalam, Demak.';
  const image = publicImage(article.imageUrl);
  const date = safeDate(article.publishedAt);
  const modified = safeDate(article.updatedAt);
  return {
    title: article.title, description,
    alternates: { canonical: url },
    openGraph: { title: article.title, description, url, type: 'article', locale: 'id_ID', siteName: SITE_NAME,
      ...(date ? { publishedTime: date } : {}), ...(modified ? { modifiedTime: modified } : {}),
      images: [{ url: image, alt: article.title }] },
    twitter: { card: 'summary_large_image', title: article.title, description, images: [image] },
  };
}
export default async function BlogPage({ params }: Props) {
  const article = await articleFor(params);
  const url = siteUrl('/blog/' + encodeURIComponent(article.slug));
  const date = safeDate(article.publishedAt), modified = safeDate(article.updatedAt);
  const structured = {
    '@context': 'https://schema.org', '@type': 'Article', headline: article.title,
    mainEntityOfPage: url, url, description: textExcerpt(article.content), image: [publicImage(article.imageUrl)],
    ...(date ? { datePublished: date } : {}), ...(modified ? { dateModified: modified } : {}),
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    inLanguage: 'id-ID',
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(structured)}} />
    <BlogDetailClient slug={article.slug} initialArticle={article} />
  </>;
}
