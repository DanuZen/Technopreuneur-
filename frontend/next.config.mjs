/** @type {import('next').NextConfig} */
import { withSentryConfig } from '@sentry/nextjs/config';

const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  trailingSlash: false,
  experimental: {
    workerThreads: false,
    cpus: 1,
    instrumentationHook: true,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Hindari korupsi cache webpack berbasis file di Windows yang memicu error './682.js'
      config.cache = { type: 'memory' };
    }
    return config;
  },
  async redirects() {
    return [
      { source: '/evaluasi', destination: '/evaluate', permanent: true },
      { source: '/cv', destination: '/evaluate', permanent: true },
      { source: '/cv-builder', destination: '/onboarding', permanent: true },
      { source: '/lowongan', destination: '/jobs', permanent: true },
      { source: '/loker', destination: '/jobs', permanent: true },
      { source: '/karir', destination: '/jobs', permanent: true },
      { source: '/masuk', destination: '/login', permanent: true },
      { source: '/daftar', destination: '/register', permanent: true },
      { source: '/tentang', destination: '/about', permanent: true },
      { source: '/tentang-kami', destination: '/about', permanent: true },
      { source: '/beranda', destination: '/', permanent: true },
      { source: '/home', destination: '/', permanent: true },
      { source: '/candidate', destination: '/dashboard', permanent: false },
      { source: '/ats', destination: '/evaluate', permanent: true },
      { source: '/apply', destination: '/jobs', permanent: false },
    ];
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const targetUrl = backendUrl.endsWith('/api') ? backendUrl : `${backendUrl}/api`;
    return [
      {
        source: '/api/:path*',
        destination: `${targetUrl}/:path*`,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  sourcemaps: {
    disable: true,
  },
});
