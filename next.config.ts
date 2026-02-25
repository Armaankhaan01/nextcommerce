import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.rajwadafurnish.com",
      },
    ],
  },
};

export default nextConfig;
