import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  output: 'standalone',
  // pdfkit reads data files from its own package folder
  serverExternalPackages: ['pdfkit'],
  outputFileTracingIncludes: {
    '/*/pdf': ['./assets/fonts/*'],
  },
};

export default nextConfig;
