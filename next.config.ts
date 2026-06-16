import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Pin the workspace root to THIS folder so Next doesn't pick a stray
  // package-lock.json in a parent directory (e.g. C:\Users\rusha).
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
