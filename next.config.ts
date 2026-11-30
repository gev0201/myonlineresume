import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const pageExtensions = ['tsx', 'ts', 'jsx', 'js'];

export default function config(phase: string): NextConfig {
  return {
    devIndicators: false,
    output: 'standalone',
    // Files such as route.dev.ts are routes only in "next dev". They hold the API
    // documentation, which must never be part of a production build.
    pageExtensions:
      phase === PHASE_DEVELOPMENT_SERVER
        ? [...pageExtensions.map((extension) => `dev.${extension}`), ...pageExtensions]
        : pageExtensions,
    // pdfkit reads data files from its own package folder
    serverExternalPackages: ['pdfkit'],
    outputFileTracingIncludes: {
      '/*/pdf': ['./assets/fonts/*'],
    },
  };
}
