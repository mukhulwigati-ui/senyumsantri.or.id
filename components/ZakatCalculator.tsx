'use client';

import React, { useState } from 'react';

type ZakatType = 'penghasilan' | 'maal' | 'emas';

export default function ZakatCalculator() {
  const [activeTab, setActiveTab] = useState<ZakatType>('penghasilan');
  
  // State Form Inputs
  const [penghasilan, setPenghasilan] = useState('');
  const [bonus, setBonus] = useState('');
  
  const [tabungan, setTabungan] = useState('');
  const [investasi, setInvestasi] = useState('');
  
  const [beratEmas, setBeratEmas] = useState('');

  const [hargaEmas, setHargaEmas] = useState('');
  const [nisabPenghasilan, setNisabPenghasilan] = useState('');
  const [haul, setHaul] = useState(false);
  const NISHAB_EMAS_GRAM = 85;

  // Format ribuan ke Rupiah saat mengetik
  const formatRupiah = (value: string) => {
    const raw = value.replace(/[^0-9]/g, '');
    return raw ? Number(raw).toLocaleString('id-ID') : '';
  };

  const getCleanNumber = (value: string) => Number(value.replace(/\./g, '')) || 0;

  const HARGA_EMAS = getCleanNumber(hargaEmas);
  const NISHAB_TAHUNAN = NISHAB_EMAS_GRAM * HARGA_EMAS;
  const NISHAB_BULANAN = getCleanNumber(nisabPenghasilan);
  const ready = activeTab === 'penghasilan' ? NISHAB_BULANAN > 0 : HARGA_EMAS > 0 && haul;
  // Estimasi 2,5 persen; bukan fatwa atau penetapan kewajiban.
  let totalWajibZakat = 0;
  let isWajib = false;
  let deskripsiNishab = '';

  if (activeTab === 'penghasilan') {
    const totalInput = getCleanNumber(penghasilan) + getCleanNumber(bonus);
    isWajib = ready && totalInput >= NISHAB_BULANAN;
    totalWajibZakat = isWajib ? Math.round(totalInput * 0.025) : 0;
    deskripsiNishab = `Nisab penghasilan bulanan yang Anda masukkan: Rp ${NISHAB_BULANAN.toLocaleString('id-ID')}.`;
  } else if (activeTab === 'maal') {
    const totalHarta = getCleanNumber(tabungan) + getCleanNumber(investasi);
    isWajib = ready && totalHarta >= NISHAB_TAHUNAN;
    totalWajibZakat = isWajib ? Math.round(totalHarta * 0.025) : 0;
    deskripsiNishab = `Estimasi nisab maal berdasarkan harga emas yang Anda masukkan: Rp ${NISHAB_TAHUNAN.toLocaleString('id-ID')} (Setara 85g Emas).`;
  } else if (activeTab === 'emas') {
    const berat = Number(beratEmas) || 0;
    isWajib = ready && berat >= NISHAB_EMAS_GRAM;
    totalWajibZakat = isWajib ? Math.round((berat * HARGA_EMAS) * 0.025) : 0;
    deskripsiNishab = `Nishab zakat emas simpanan minimal adalah ${NISHAB_EMAS_GRAM} gram.`;
  }

  return (
    <div className="w-full max-w-3xl mx-auto bg-white border border-gray-200 rounded-none shadow-sm overflow-hidden">
      {/* Tab Menu Utama */}
      <div className="flex border-b border-gray-200 text-xs font-bold text-gray-400">
        <button
          onClick={() => setActiveTab('penghasilan')}
          className={`flex-1 py-4 text-center transition focus:outline-none rounded-none ${
            activeTab === 'penghasilan' ? 'text-emerald-600 bg-gray-50/50 border-b-2 border-emerald-600 font-black' : 'hover:text-gray-600 border-b-2 border-transparent'
          }`}
        >
          💼 ZAKAT PENGHASILAN
        </button>
        <button
          onClick={() => setActiveTab('maal')}
          className={`flex-1 py-4 text-center transition focus:outline-none rounded-none ${
            activeTab === 'maal' ? 'text-emerald-600 bg-gray-50/50 border-b-2 border-emerald-600 font-black' : 'hover:text-gray-600 border-b-2 border-transparent'
          }`}
        >
          💰 ZAKAT MAAL / TABUNGAN
        </button>
        <button
          onClick={() => setActiveTab('emas')}
          className={`flex-1 py-4 text-center transition focus:outline-none rounded-none ${
            activeTab === 'emas' ? 'text-emerald-600 bg-gray-50/50 border-b-2 border-emerald-600 font-black' : 'hover:text-gray-600 border-b-2 border-transparent'
          }`}
        >
          ✨ ZAKAT EMAS
        </button>
      </div>

      <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        
        {/* KOLOM KIRI: FORM DATA MASUKAN */}
        <div className="space-y-4 text-left">
          <p className="text-[11px] text-gray-400 font-medium leading-relaxed mb-2">
            ℹ️ {deskripsiNishab}
          </p>

          {activeTab === 'penghasilan' ? (
            <label className="block text-sm text-gray-600">
              Nisab penghasilan bulanan (Rp)
              <input className="mt-1 w-full border p-2" inputMode="numeric" value={nisabPenghasilan} onChange={e=>setNisabPenghasilan(formatRupiah(e.target.value))} placeholder="Isi sesuai tahun yang berlaku" />
            </label>
          ) : (
            <>
              <label className="block text-sm text-gray-600">
                Harga emas per gram (Rp)
                <input className="mt-1 w-full border p-2" inputMode="numeric" value={hargaEmas} onChange={e=>setHargaEmas(formatRupiah(e.target.value))} placeholder="Masukkan harga emas yang berlaku" />
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-700">
                <input type="checkbox" checked={haul} onChange={e=>setHaul(e.target.checked)} /> Harta ini telah dimiliki selama satu tahun (haul)
              </label>
            </>
          )}
          <p className="text-xs text-gray-600">
            Rujukan: <a className="underline" href="https://www.baznas.go.id/zakatpenghasilan">BAZNAS — zakat penghasilan</a> dan <a className="underline" href="https://www.baznas.go.id/zakatemas">zakat emas</a>. Pastikan ketentuan yang sesuai dengan keadaan Anda kepada amil atau ulama.
          </p>

          {activeTab === 'penghasilan' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-gray-500 block mb-1.5">Pendapatan Bulanan (Gaji Pokok)</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-gray-400">Rp</span>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-none pl-9 pr-3.5 py-2.5 text-xs font-bold text-gray-800 focus:outline-emerald-500"
                    placeholder="Contoh: 10.000.000"
                    value={penghasilan}
                    onChange={(e) => setPenghasilan(formatRupiah(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-gray-500 block mb-1.5">Pendapatan Lain / Bonus (Opsional)</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-gray-400">Rp</span>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-none pl-9 pr-3.5 py-2.5 text-xs font-bold text-gray-800 focus:outline-emerald-500"
                    placeholder="0"
                    value={bonus}
                    onChange={(e) => setBonus(formatRupiah(e.target.value))}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'maal' && (
            <>
              <div>
                <label className="text-[11px] font-bold text-gray-500 block mb-1.5">Total Uang Simpanan (Tabungan/Deposito/Cash)</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-gray-400">Rp</span>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-none pl-9 pr-3.5 py-2.5 text-xs font-bold text-gray-800 focus:outline-emerald-500"
                    placeholder="Contoh: 150.000.000"
                    value={tabungan}
                    onChange={(e) => setTabungan(formatRupiah(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-gray-500 block mb-1.5">Nilai Aset Reksadana / Saham / Emas Batangan</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-gray-400">Rp</span>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-none pl-9 pr-3.5 py-2.5 text-xs font-bold text-gray-800 focus:outline-emerald-500"
                    placeholder="0"
                    value={investasi}
                    onChange={(e) => setInvestasi(formatRupiah(e.target.value))}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'emas' && (
            <div>
              <label className="text-[11px] font-bold text-gray-500 block mb-1.5">Total Berat Emas Yang Disimpan (Gram)</label>
              <div className="relative flex items-center">
                <input
                  type="number"
                  className="w-full border border-gray-200 rounded-none px-3.5 py-2.5 text-xs font-bold text-gray-800 focus:outline-emerald-500"
                  placeholder="Contoh: 90"
                  value={beratEmas}
                  onChange={(e) => setBeratEmas(e.target.value)}
                />
                <span className="absolute right-3.5 text-xs font-bold text-gray-400">Gram</span>
              </div>
            </div>
          )}
        </div>

        {/* KOLOM KANAN: HASIL KALKULASI & ACTION BUTTON */}
        <div className="bg-gray-50 border border-gray-100 p-6 text-center space-y-4 flex flex-col justify-between h-full rounded-none">
          <div className="space-y-2 text-left md:text-center">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
              Estimasi Zakat Anda
            </span>
            <div className="text-3xl font-black text-emerald-600 tracking-tight py-2">
              {ready ? `Rp ${totalWajibZakat.toLocaleString('id-ID')}` : '—'}
            </div>
            <div className="text-[11px] leading-relaxed font-medium text-gray-500">
              {!ready ? <span>Lengkapi nisab atau harga emas dan informasi haul terlebih dahulu.</span> : totalWajibZakat > 0 ? (
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 uppercase tracking-wide">
                  Perkiraan mencapai nisab
                </span>
              ) : (
                <span className="text-gray-400 italic">
                  Berdasarkan nilai yang dimasukkan, perkiraan belum mencapai nisab.
                </span>
              )}
            </div>
          </div>

          <a href="/kontak" className="w-full bg-emerald-600 text-white font-bold py-3.5 text-xs uppercase tracking-widest hover:bg-emerald-700">Hubungi Pengelola</a>
          <p className="text-xs text-gray-500">Tidak ada transaksi otomatis dari perhitungan ini.</p>
        </div>

      </div>
    </div>
  );
}