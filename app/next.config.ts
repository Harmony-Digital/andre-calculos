import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(process.env.ANDRE_LOCAL_BUILD === "1" && !process.env.VERCEL
    ? {
        experimental: {
          ...(process.env.ANDRE_LOCAL_REVIEW === "1"
            ? { serverActions: { bodySizeLimit: "12mb" } }
            : {}),
          turbopackPluginRuntimeStrategy: "workerThreads" as const,
        },
      }
    : {}),
  ...(process.env.ANDRE_VALIDATION_MODE === "1" &&
  process.env.VERCEL_PROJECT_ID === "prj_tdmzmC6utVU2fHPz0iVhroMD8NtI"
    ? { experimental: { serverActions: { bodySizeLimit: "4mb" } } }
    : {}),
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: {
    "/api/processes/*/decisions/pdf": ["./public/pdf-fonts/*.woff"],
    "/api/quotes/*/pdf": ["./public/pdf-fonts/*.woff"],
    "/app/orcamentos/*": ["./public/pdf-fonts/*.woff"],
    "/painel/orcamentos/*": ["./public/pdf-fonts/*.woff"],
    "/api/cron/contract-pdfs": ["./public/pdf-fonts/*.woff"],
  },
  logging: {
    incomingRequests: false,
    serverFunctions: false,
    browserToTerminal: false,
  },
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
