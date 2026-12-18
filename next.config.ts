import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Set PREPAI_BUILD_DIR to build alongside a running dev server without sharing .next.
  distDir: process.env.PREPAI_BUILD_DIR || ".next",
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["chromadb", "pdf-parse"],
};

export default nextConfig;
