import { NextResponse } from 'next/server';
import { getCampaign } from '@/lib/public-content';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const data = await getCampaign(slug);
    if (!data) return NextResponse.json({ success: false, message: 'Campaign tidak ditemukan' }, { status: 404 });
    return NextResponse.json({ success: true, data: { title: data.title, description: data.description, imageUrl: data.imageUrl || null } }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30' } });
  } catch {
    return NextResponse.json({ success: false, error: 'Program belum dapat dimuat.' }, { status: 503 });
  }
}
