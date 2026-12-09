import type { NextConfig } from "next";

function resolveBackendTarget(): string | null {
  const explicit = (process.env.API_PROXY_TARGET || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api\/v1$/i, "")
    .replace(/\/+$/, "");
  if (explicit) return explicit;

  const publicApi = (process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (/^https?:\/\//i.test(publicApi)) {
    return publicApi.replace(/\/api\/v1$/i, "").replace(/\/+$/, "");
  }

  if (process.env.VERCEL === "1") {
    return null;
  }

  return "http://127.0.0.1:8080";
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const backend = resolveBackendTarget();
    if (!backend) return [];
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
