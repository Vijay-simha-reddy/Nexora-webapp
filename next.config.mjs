import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const api = process.env.SERVER_URL || "http://localhost:4000";

/** @type {import('next').NextConfig} */
export default {
  transpilePackages: ["@pkg/shared-types", "@pkg/shared-validators"],
  turbopack: { root },
  poweredByHeader: false,
  compress: false, // compression would buffer streamed (SSE) responses
  experimental: { proxyTimeout: 190_000, proxyClientMaxBodySize: "210mb" },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${api}/api/:path*` },
      { source: "/widget.js", destination: `${api}/widget.js` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
};
