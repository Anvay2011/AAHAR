import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // lets `next dev` be shown through a cloudflared tunnel (see README)
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
