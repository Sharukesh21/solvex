import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Keep empty — do NOT set turbopack key; let next build default to webpack
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "https://ev-chatbot-backend.onrender.com/api/:path*",
      },
    ];
  },
};

export default nextConfig;
