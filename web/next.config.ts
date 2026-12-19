import type { NextConfig } from "next";

// Static export, served from S3 and CloudFront once deployed.
const config: NextConfig = {
  output: "export",
  // The browser tests run a second copy with its own build folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  reactStrictMode: true,
  devIndicators: false,
  images: { unoptimized: true },
  // The repo wide lint covers this app.
  eslint: { ignoreDuringBuilds: true },
};

export default config;
