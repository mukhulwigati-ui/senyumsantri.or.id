import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CampaignDetailClient from '@/components/CampaignDetailClient';
import { getCampaign } from '@/lib/public-content';
import { siteUrl, SITE_NAME, publicImage, textExcerpt } from '@/lib/site';

type Props = {
  params: Promise<{slug:string}>;
  searchParams: Promise<{ref?:string|string[]}>;
};
export const revalidate = 60;
async function campaignFor(params: Props['params']) {
  const { slug } = await params;
  const item = await getCampaign(slug);
  if (!item || !item.title?.trim() || !item.slug) notFound();
  return item;
}
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const item = await campaignFor(params);
  const url = siteUrl('/campaign/' + encodeURIComponent(item.slug));
  const description = textExcerpt(item.description) || 'Informasi program kebaikan Pondok Matan Darussalam.';
  const image = publicImage(item.imageUrl);
  return {
    title: item.title, description, alternates: { canonical: url },
    openGraph: { title: item.title, description, url, locale: 'id_ID', siteName: SITE_NAME, type: 'website', images: [{ url: image, alt: item.title }] },
    twitter: { card: 'summary_large_image', title: item.title, description, images: [image] },
  };
}
export default async function CampaignPage({params,searchParams}: Props) {
  const item = await campaignFor(params);
  const { ref } = await searchParams;
  const referral = Array.isArray(ref) ? ref[0] || null : ref || null;
  return <>
    <nav aria-label="Breadcrumb" className="max-w-5xl mx-auto px-4 pt-6 text-sm text-gray-600">
      <a href="/program" className="underline">Program Kebaikan</a> / <span>{item.title}</span>
    </nav>
    <CampaignDetailClient slug={item.slug} referral={referral} />
  </>;
}
