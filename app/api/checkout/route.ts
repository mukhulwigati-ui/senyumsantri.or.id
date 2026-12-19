import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@sanity/client';
import { randomUUID, randomBytes, createHmac, createCipheriv, createDecipheriv } from 'node:crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ADMIN = '6285555555124';
const SITE = 'https://senyumsantri.or.id';
const TTL = 60 * 60 * 24 * 2;
const orderPattern = /^DANA-[a-f0-9-]{36}$/;
type Data = { orderId: string; slug: string; title: string; amount: number; donorName: string; donorPhone: string; fundraiserPhone: string; expires: number };
type Transaction = {_id: string; _rev: string; status?: string; confirmationStatus?: string; confirmationAttempts?: number; amount?: number; slug?: string};
function secrets() {
  const fonnte = process.env.FONNTE_TOKEN?.trim();
  const token = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!fonnte || !token) throw new Error('Missing payment configuration');
  const key = createHmac('sha256', fonnte).update('senyumsantri-dana-confirmation-v1').digest();
  const db = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || 'lsnco71s',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production',
    apiVersion: '2026-09-30', useCdn: false, token, timeout: 12000, maxRetries: 0 });
  return {fonnte, key, db};
}
function reply(data: object, status = 200) {
  return NextResponse.json(data, {status, headers: {'Cache-Control':'no-store'}});
}
const fail = (error: string, status = 400, extra: object = {}) => reply({success:false,error,...extra},status);
function clean(input: unknown, limit: number) {
  return typeof input === 'string' ? input.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit) : '';
}
function phone(input: unknown) {
  if (typeof input !== 'string' || !/^[+\d\s().-]+$/.test(input)) return '';
  let p = input.replace(/\D/g,'');
  if (p.startsWith('0')) p='62'+p.slice(1);
  return /^\d{9,15}$/.test(p) ? p : '';
}
function seal(data: Data, key: Buffer) {
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm',key,iv);
  const bytes = Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64url');
}
function unseal(request: NextRequest, id: string, key: Buffer): Data | null {
  if (!orderPattern.test(id)) return null;
  try {
    const token = request.cookies.get('ss_'+id)?.value;
    if (!token || token.length > 3800) return null;
    const buf=Buffer.from(token,'base64url');
    const decipher=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));
    decipher.setAuthTag(buf.subarray(12,28));
    const data=JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)),decipher.final()]).toString('utf8')) as Data;
    return data.orderId===id && data.expires>Date.now() ? data : null;
  } catch { return null; }
}
function validOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return request.headers.get('content-type')?.toLowerCase().startsWith('application/json') &&
    (!origin || origin === request.nextUrl.origin || origin === SITE || origin === 'https://www.senyumsantri.or.id') &&
    request.headers.get('sec-fetch-site') !== 'cross-site';
}
async function limit(db: ReturnType<typeof createClient>, key: Buffer, ip: string, action: 'confirm'|'order') {
  const bucket = Math.floor(Date.now()/600000);
  const hash = createHmac('sha256',key).update('limit:'+action+':'+bucket+':'+ip).digest('hex');
  const id='danaConfirmationLimit.'+hash;
  await db.createIfNotExists({_id:id,_type:'danaConfirmationLimit',count:0,expiresAt:new Date((bucket+1)*600000).toISOString()});
  for (let i=0;i<4;i++) {
    const doc=await db.getDocument(id) as {_id:string;_rev:string;count:number}|undefined;
    if (!doc || doc.count>=(action==='confirm'?8:12)) return false;
    try { await db.patch(id).ifRevisionId(doc._rev).inc({count:1}).commit(); return true; }
    catch { if(i===3) return false; }
  }
  return false;
}
export async function GET(request: NextRequest) {
  try {
    const {key,db}=secrets();
    const id=request.nextUrl.searchParams.get('order_id') || '';
    const data=unseal(request,id,key);
    if (!data) return fail('Sesi pembayaran tidak ditemukan atau sudah berakhir. Jika sudah transfer, hubungi admin dengan nomor pesanan.',404);
    const doc=await db.getDocument('donationTransaction.'+id) as Transaction|undefined;
    if (!doc || doc.amount!==data.amount || doc.slug!==data.slug) return fail('Pesanan tidak ditemukan.',404);
    return reply({success:true,orderId:id,title:data.title,amount:data.amount,donorName:data.donorName,confirmationStatus:doc.confirmationStatus || 'pending'});
  } catch { return fail('Halaman pembayaran belum dapat dimuat. Silakan hubungi admin.',503); }
}
async function confirm(request: NextRequest, id: string) {
  const {fonnte,key,db}=secrets();
  const data=unseal(request,id,key);
  if (!data) return fail('Sesi pembayaran tidak ditemukan atau berakhir. Hubungi admin dengan nomor pesanan.',403);
  const docId='donationTransaction.'+id;
  const doc=await db.getDocument(docId) as Transaction|undefined;
  if (!doc || doc.amount!==data.amount || doc.slug!==data.slug) return fail('Pesanan tidak ditemukan.',404);
  if (doc.confirmationStatus==='sent') return reply({success:true,confirmationStatus:'sent'});
  if (doc.confirmationStatus==='sending'||doc.confirmationStatus==='unknown') return fail('Konfirmasi sedang diproses atau status pengiriman belum diketahui. Hubungi admin dengan nomor pesanan; jangan bayar ulang.',409,{confirmationStatus:'unknown'});
  if ((doc.confirmationAttempts || 0)>=2) return fail('Batas pengiriman tercapai. Hubungi admin dengan nomor pesanan.',429,{confirmationStatus:'unknown'});
  const ip=request.headers.get('cf-connecting-ip') || 'unknown';
  if (!(await limit(db,key,ip,'confirm'))) return fail('Terlalu banyak permintaan. Coba lagi dalam beberapa menit.',429);
  try {
    await db.patch(docId).ifRevisionId(doc._rev).set({confirmationStatus:'sending',confirmationAttempts:(doc.confirmationAttempts||0)+1}).commit();
  } catch { return fail('Konfirmasi sedang diproses. Muat ulang halaman untuk memeriksa status.',409,{confirmationStatus:'unknown'}); }
  const currency=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(data.amount);
  const message=[
    'KONFIRMASI DONASI QRIS DANA — MENUNGGU VERIFIKASI',
    'Nama: '+data.donorName, 'WhatsApp: '+data.donorPhone,
    'Program: '+data.title, 'Nominal: '+currency, 'ID pesanan: '+id,
    ...(data.fundraiserPhone?['Fundraiser: '+data.fundraiserPhone]:[]),
    'Donatur menekan tombol konfirmasi. Mohon cocokkan dengan mutasi DANA sebelum menyatakan lunas.'
  ].join('\n');
  let state='unknown';
  try {
    const response=await fetch('https://api.fonnte.com/send',{
      method:'POST',headers:{Authorization:fonnte,'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({target:ADMIN,message}),signal:AbortSignal.timeout(15000),cache:'no-store'
    });
    const result=await response.json().catch(()=>null);
    if(response.ok && result?.status===true) state='sent';
    else if(result?.status===false) state='failed';
  } catch { /* Ketidakpastian pengiriman tidak boleh memicu pesan duplikat. */ }
  try {
    await db.patch(docId).set({confirmationStatus:state,...(state==='sent'?{confirmedAt:new Date().toISOString()}: {})}).commit();
  } catch { return fail('Status pengiriman belum dapat disimpan. Hubungi admin dengan nomor pesanan.',503,{confirmationStatus:'unknown'}); }
  if(state==='sent') return reply({success:true,confirmationStatus:'sent'});
  if(state==='failed') return fail('Fonnte menolak pengiriman. Silakan coba sekali lagi atau hubungi admin.',502,{confirmationStatus:'failed'});
  return fail('Status pengiriman belum diketahui. Hubungi admin dengan nomor pesanan; jangan bayar ulang.',502,{confirmationStatus:'unknown'});
}
export async function POST(request: NextRequest) {
  try {
    if (!validOrigin(request)) return fail('Permintaan tidak valid.',403);
    const raw=await request.text();
    if(raw.length>6000) return fail('Data terlalu panjang.',413);
    const body=JSON.parse(raw);
    if(!body || typeof body!=='object' || Array.isArray(body)) return fail('Data tidak valid.');
    if(body.action==='confirm') return await confirm(request,clean(body.orderId,64));
    const slug=clean(body.slug,200);
    const amount=body.amount;
    const donorName=clean(body.donorName,150)||'Hamba Allah';
    const donorPhone=phone(body.donorPhone);
    const fundraiserPhone=phone(body.fundraiserPhone);
    if (!slug || !donorPhone || !Number.isSafeInteger(amount) || amount<500 || amount>10000000) return fail('Isi program, nomor WhatsApp yang valid, serta nominal Rp500–Rp10.000.000.');
    if(body.paymentMethod && body.paymentMethod!=='qris') return fail('Metode yang tersedia adalah QRIS DANA.');
    const {key,db}=secrets();
    if (!(await limit(db,key,request.headers.get('cf-connecting-ip')||'unknown','order'))) return fail('Terlalu banyak permintaan. Coba lagi dalam beberapa menit.',429);
    const program=await db.fetch<{title?: string}|null>('*[(_type == "program" || _type == "campaign") && slug.current == $slug][0]{title}',{slug});
    if(!program) return fail('Program tidak ditemukan.',404);
    const title=clean(program.title,200)||slug;
    const id='DANA-'+randomUUID();
    const createdAt=new Date().toISOString();
    const data:Data={orderId:id,slug,title,amount,donorName,donorPhone,fundraiserPhone,expires:Date.now()+TTL*1000};
    // Nama dan nomor telepon tidak disimpan di dataset Sanity publik.
    await db.create({_id:'donationTransaction.'+id,_type:'donationTransaction',orderId:id,
      amount,totalAmount:amount,slug,paymentMethod:'qris_dana',status:'pending',gatewayStatus:'pending',
      creationStatus:'created',confirmationStatus:'pending',createdAt,siteName:'Pondok Matan Darussalam',siteUrl:SITE});
    const response=reply({success:true,orderId:id,paymentUrl:'/pay-qris/'+id});
    response.cookies.set('ss_'+id,seal(data,key),{httpOnly:true,secure:true,sameSite:'strict',path:'/api/checkout',maxAge:TTL});
    return response;
  } catch (error) {
    console.error('QRIS DANA checkout error', {name:error instanceof Error?error.name:'UnknownError'});
    return fail('Sistem donasi belum dapat memproses permintaan. Silakan hubungi admin.',503);
  }
}
