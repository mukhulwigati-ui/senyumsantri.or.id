// next.config.ts
import type { NextConfig } from "next";
import withPWA from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  async headers() {
    const privatePaths = ['/studio/:path*', '/fundraiser/stats/:path*', '/payment/:path*', '/pay-qris/:path*', '/thank-you/:path*', '/api/:path*'];
    return [
      ...privatePaths.map(source => ({ source, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })),
      { source: '/search/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
    ];
  },
  async redirects() {
    return [
      { source: '/campaign/zakat-maal-dan-penghasilan', destination: '/kalkulator', permanent: true },
      { source: '/zakat', destination: '/kalkulator', permanent: true },
      { source: '/images/placeholder.jpg', destination: '/images/banner-utama.png', permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        port: '',
        pathname: '/images/**',
      },
    ],
  },
  // 🚀 PERBAIKAN: Objek turbopack diletakkan di root sesuai instruksi log eror Next.js 16
  turbopack: {},
} as any;

export default withPWA({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
})(nextConfig);