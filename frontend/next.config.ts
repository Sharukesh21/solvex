import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Keep empty — do NOT set turbopack key; let next build default to webpack
};

export default nextConfig;
