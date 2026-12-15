import path from "node:path";
import type { NextConfig } from "next";
import { securityHeaders } from "../infrastructure/next-security";

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
  headers: securityHeaders,
};

export default config;
