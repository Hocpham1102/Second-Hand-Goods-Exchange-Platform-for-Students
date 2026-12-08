import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backend = process.env.API_PROXY_TARGET || "http://127.0.0.1:8080";
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
      { source: "/ws", destination: `${backend}/ws` },
      { source: "/ws/:path*", destination: `${backend}/ws/:path*` },
      { source: "/ws-native", destination: `${backend}/ws-native` },
    ];
  },
};

export default nextConfig;
