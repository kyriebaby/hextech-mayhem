import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "opgg-static.akamaized.net",
      },
    ],
  },
};

export default nextConfig;
