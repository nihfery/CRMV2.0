import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  output: "standalone",
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: "/favicon.svg", destination: "/sites/clivo/favicon.svg" },
      { source: "/apple-touch-icon.png", destination: "/sites/clivo/apple-touch-icon.png" },
      { source: "/clivo/photos/:path*", destination: "/sites/clivo/photos/:path*" },
      { source: "/clivo/fonts/:path*", destination: "/sites/clivo/fonts/:path*" },
    ];
  },
};

export default nextConfig;
