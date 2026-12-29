import { createClient } from '@sanity/client';
import { cache } from 'react';
import { publicSlug, textExcerpt } from './site';

const publicClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || 'lsnco71s',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production',
  apiVersion: '2026-09-27',
  useCdn: true,
  perspective: 'published',
  timeout: 10000,
  maxRetries: 1,
});

type Detail = {
  slug: string;
  title: string;
  imageUrl?: string;
  description?: unknown;
  publishedAt?: string;
  updatedAt?: string;
  content?: unknown;
  alt?: string;
  caption?: string;
  category?: string;
};

const articleQuery = '*[_type == "news" && !(_id in path("drafts.**")) && lower(slug.current) == lower($slug) && defined(title)][0]{"slug":slug.current,title,"imageUrl":image.asset->url,"alt":image.alt,"caption":image.caption,"category":coalesce(category->title,category),content[]{...,asset->{...,url},markDefs[]{...,_type=="reference"=>{"slug":@->slug.current}}},publishedAt,"updatedAt":_updatedAt}';
const campaignQuery = '*[_type == "program" && !(_id in path("drafts.**")) && slug.current == $slug && defined(title)][0]{"slug":slug.current,title,description,"imageUrl":coalesce(mainImage.asset->url,image.asset->url,thumbnail.asset->url,banner.asset->url)}';

// Reject absent slugs; network errors intentionally propagate, not as fabricated 404.
export const getArticle = cache(async (slug: string) => publicSlug(slug)
  ? publicClient.fetch<Detail | null>(articleQuery, { slug }) : null);
export const getCampaign = cache(async (slug: string) => publicSlug(slug)
  ? publicClient.fetch<Detail | null>(campaignQuery, { slug }) : null);

export type NewsItem = {
  id?: string; slug: string; title: string; image?: string; category?: string;
  timeAgo?: string; excerpt?: string;
};
type NewsRecord = NewsItem & {publishedAt?: string; content?: unknown};
export async function getPublicNews(): Promise<NewsItem[]> {
  const rows = await publicClient.fetch<NewsRecord[]>(`*[_type == "news" && defined(slug.current) && defined(title) && !(_id in path("drafts.**"))] | order(coalesce(publishedAt,_createdAt) desc)[0...100] {
    "id":_id,"slug":slug.current,title,"image":image.asset->url,"category":coalesce(category->title, category, "Kabar Terbaru"),publishedAt, "excerpt":pt::text(content)
  }`);
  return rows.filter(r=>publicSlug(r.slug) && typeof r.title === 'string' && r.title.trim()).map(({publishedAt, ...item}) => ({
    ...item, excerpt: textExcerpt(item.excerpt, 180),
    timeAgo: typeof publishedAt === 'string' && Number.isFinite(Date.parse(publishedAt))
      ? new Date(publishedAt).toLocaleDateString('id-ID',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Jakarta'}) : undefined,
  }));
}

export async function getPublicSitemapItems() {
  return publicClient.fetch<{programs: {slug:string,updatedAt?:string}[]; articles: {slug:string,updatedAt?:string,publishedAt?:string}[]}>(`{
    "programs": *[_type=="program" && defined(slug.current) && defined(title) && !(_id in path("drafts.**"))]{"slug":slug.current,"updatedAt":_updatedAt},
    "articles": *[_type=="news" && defined(slug.current) && defined(title) && !(_id in path("drafts.**"))]{"slug":slug.current,"updatedAt":_updatedAt,publishedAt}
  }`);
}

export async function getProgramCards() {
  const rows = await publicClient.fetch<{id:string;slug:string;title:string;category?:string;image?:string;collectedRaw?:number;targetAmount?:number}[]>(`*[_type=="program" && defined(slug.current) && defined(title) && !(_id in path("drafts.**"))] | order(_createdAt desc) {
    "id":_id,"slug":slug.current,title,category,"image":image.asset->url,collectedRaw,targetAmount
  }`);
  return rows.filter(r=>publicSlug(r.slug) && typeof r.title === 'string' && r.title.trim()).map(r=>({
    ...r, image:r.image||'/images/banner-utama.png',
    category:r.category||'Kemanusiaan',
    collectedRaw:Number(r.collectedRaw||0),
    targetAmount:Number(r.targetAmount||50000000),
    collected:'Rp '+Number(r.collectedRaw||0).toLocaleString('id-ID'),
    target:'Rp '+Number(r.targetAmount||50000000).toLocaleString('id-ID'),
  }));
}
