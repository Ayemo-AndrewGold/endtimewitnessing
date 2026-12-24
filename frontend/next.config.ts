import type { NextConfig } from "next";

const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000");
const uploadPath = `${apiUrl.pathname.replace(/\/+$/, "")}/uploads/**`;

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [{
      protocol: apiUrl.protocol === "https:" ? "https" : "http",
      hostname: apiUrl.hostname,
      port: apiUrl.port,
      pathname: uploadPath,
    }],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
