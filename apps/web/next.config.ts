import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; let Next compile them.
  transpilePackages: ['@trading-app/core', '@trading-app/market', '@trading-app/shared'],
  // Monorepo: resolve from the repo root so hoisted node_modules are found.
  turbopack: { root: path.join(__dirname, '../..') },
  reactStrictMode: true,
};

export default nextConfig;
