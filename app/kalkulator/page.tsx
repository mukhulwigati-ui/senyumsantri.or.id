import React from 'react';
import { SITE_URL, SITE_IMAGE } from '@/lib/site';
import ZakatCalculator from '@/components/ZakatCalculator';

export const metadata = {
  title: 'Kalkulator Zakat Penghasilan, Maal & Emas',
  description: 'Perkirakan zakat penghasilan, maal, dan emas dengan nisab atau harga emas yang Anda masukkan.',
  alternates: { canonical: SITE_URL + '/kalkulator' },
  openGraph: { title: 'Kalkulator Zakat Penghasilan, Maal & Emas', description: 'Estimasi zakat menggunakan nilai nisab atau harga emas yang Anda masukkan.', url: SITE_URL + '/kalkulator', images: [SITE_IMAGE] },
  twitter: { card: 'summary_large_image', title: 'Kalkulator Zakat Penghasilan, Maal & Emas', images: [SITE_IMAGE] },
};

export default function KalkulatorPage() {
  return (
    <div className="min-h-screen bg-gray-50 px-4 md:px-16 py-16 text-center">
      <div className="max-w-3xl mx-auto space-y-4 mb-8">
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#333333] tracking-tight">
          🧮 Kalkulator Zakat Digital
        </h1>
        <p className="text-gray-500 font-medium text-sm max-w-xl mx-auto">
          Alat perkiraan untuk membantu memahami nisab dan kadar zakat. Sesuaikan nilai nisab dan harga emas dengan rujukan resmi yang berlaku.
        </p>
      </div>

      <ZakatCalculator />
    </div>
  );
}