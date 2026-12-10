import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The preview uses next start; the Docker build produces its own minimal server.
  output: process.env.JP_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  experimental: { cpus: 1 },
  images: { unoptimized: true },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
};

export default nextConfig;
