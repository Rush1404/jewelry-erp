import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  eslint: {
    // Don't fail the production build on lint errors (fix them at leisure).
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;