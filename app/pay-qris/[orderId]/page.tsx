'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

type Details={orderId:string;title:string;amount:number;donorName:string;confirmationStatus:string};
export default function PayQrisPage() {
  const params=useParams();
  const orderId=typeof params?.orderId==='string'?params.orderId:'';
  const [details,setDetails]=useState<Details|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [imageReady,setImageReady]=useState(false);
  const [imageError,setImageError]=useState(false);
  const lock=useRef(false);
  const isDana=/^DANA-[a-f0-9-]{36}$/.test(orderId);
  useEffect(()=>{
    if(!isDana){setLoading(false); return;}
    const ac=new AbortController();
    fetch('/api/checkout?order_id='+encodeURIComponent(orderId),{cache:'no-store',signal:ac.signal})
      .then(async r=>{const json=await r.json();if(!r.ok||!json.success)throw new Error(json.error||'Pesanan tidak ditemukan.');setDetails(json);})
      .catch(e=>{if(!ac.signal.aborted)setError(e instanceof Error?e.message:'Gagal memuat pesanan.');})
      .finally(()=>{if(!ac.signal.aborted)setLoading(false);});
    return ()=>ac.abort();
  },[isDana,orderId]);
  async function confirm() {
    if(lock.current||!details||!imageReady) return;
    lock.current=true;setBusy(true);setError('');
    try {
      const r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'confirm',orderId}),cache:'no-store',signal:AbortSignal.timeout(45000)});
      const json=await r.json();
      if(json.confirmationStatus) setDetails(d=>d?{...d,confirmationStatus:json.confirmationStatus}:null);
      if(!r.ok||!json.success) setError(json.error||'Konfirmasi belum berhasil.');
    } catch {
      setDetails(d=>d?{...d,confirmationStatus:'unknown'}:null);
      setError('Status pengiriman belum diketahui. Hubungi admin dengan ID pesanan; jangan transfer ulang.');
    } finally { lock.current=false;setBusy(false); }
  }
  const sent=details?.confirmationStatus==='sent';
  const uncertain=['sending','unknown'].includes(details?.confirmationStatus||'');
  return (
    <main className="min-h-screen bg-emerald-50/60 px-4 py-8 sm:py-12">
      <section className="mx-auto max-w-md rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
        <header className="mb-6 text-center">
          <p className="text-sm font-semibold text-emerald-700">Senyum Santri · Pondok Matan Darussalam</p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">Pembayaran QRIS DANA</h1>
        </header>
        {!isDana ? <div className="space-y-4 text-sm text-gray-700">
          <p>Pesanan ini bukan pesanan QRIS DANA baru. Untuk transaksi sebelumnya, buka halaman pembayaran lama.</p>
          <a href={'/payment?order_id='+encodeURIComponent(orderId)} className="block rounded-lg bg-emerald-700 p-3 text-center font-bold text-white">Lihat pembayaran sebelumnya</a>
        </div> : loading ? <p className="py-8 text-center text-gray-600">Menyiapkan QRIS…</p> : !details ?
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}<p className="mt-2 break-all text-xs">ID pesanan: {orderId}</p></div> :
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-sm text-emerald-900">{details.title}</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-800">Nominal donasi</p>
              <p className="text-3xl font-bold tabular-nums text-emerald-900">Rp {details.amount.toLocaleString('id-ID')}</p>
            </div>
            <p className="text-center text-sm leading-relaxed text-gray-600">Pindai QRIS melalui DANA atau aplikasi perbankan dan dompet digital yang mendukung QRIS. Masukkan nominal sesuai di atas. Periksa nama merchant sebelum membayar.</p>
            {/* Gambar merchant asli; gunakan ukuran penuh tanpa memotong kode. */}
            <img src="/images/qris-matan.jpeg" alt="QRIS resmi Pondok Matan Darussalam" className="mx-auto block h-auto w-full max-w-[320px] rounded-lg border border-gray-100" onLoad={()=>setImageReady(true)} onError={()=>{setImageError(true);setImageReady(false);}} />
            {imageError&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Gambar QRIS belum dapat dimuat. Jangan membayar melalui kode lain.</p>}
            {imageReady&&<a href="/images/qris-matan.jpeg" download="QRIS-Pondok-Matan.jpeg" className="block text-center text-sm font-semibold text-emerald-700 underline">Simpan gambar QRIS</a>}
            {sent ? <div role="status" className="rounded-xl bg-emerald-50 p-4 text-center text-emerald-900"><p className="font-bold">Konfirmasi diterima</p><p className="mt-1 text-sm">Pesan telah diajukan ke WhatsApp admin. Admin akan memverifikasi pembayaran. Jangan transfer ulang.</p></div> : uncertain ? <div role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Konfirmasi sedang diproses atau statusnya belum diketahui. Hubungi admin dengan ID pesanan, jangan transfer ulang.</div> :
              <>
                <p className="text-center text-xs leading-relaxed text-gray-600">Setelah berhasil membayar, klik tombol di bawah. Nama, nomor WhatsApp, program, dan nominal akan dikirim ke admin untuk verifikasi.</p>
                <button type="button" onClick={confirm} disabled={busy||!imageReady} className="w-full rounded-xl bg-emerald-700 px-4 py-4 text-center font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{busy?'Mengirim konfirmasi…':'Konfirmasi Pembayaran'}</button>
              </>}
            {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            <div className="break-words rounded-lg border border-gray-100 bg-gray-50 p-3 text-xs text-gray-600"><p>Donatur: {details.donorName}</p><p className="mt-1 break-all">ID pesanan: {details.orderId}</p><p className="mt-1">Status pembayaran: menunggu verifikasi admin</p></div>
          </div>}
      </section>
    </main>
  );
}
