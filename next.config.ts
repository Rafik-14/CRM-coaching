import type { NextConfig } from "next";

/**
 * Content-Security-Policy: everything (scripts, styles, images, fonts, requests) must come from the site itself; no
 * plugins, no framing, forms only post to the site. Inline scripts/styles stay allowed: Next.js needs them unless every
 * page gets a per-request nonce, which would turn off static rendering. Production only (dev tooling needs eval).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 90, 95],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Self-contained server bundle for the Docker image.
  output: "standalone",
  // OpenCV (notes scanner) is a large WebAssembly build: load it from node_modules at runtime, not bundled.
  serverExternalPackages: ["@techstark/opencv-js", "@react-pdf/renderer", "exceljs"],
  // …and since it is required at runtime, ship it explicitly in the standalone build (pages using the scanner).
  outputFileTracingIncludes: {
    "/contacts/**": ["./node_modules/@techstark/opencv-js/package.json", "./node_modules/@techstark/opencv-js/dist/opencv.js"],
    // Révélateur report PDF: brand fonts read from disk when the report is built (link page, cron, coach's CRM).
    "/revelateur/**": ["./src/server/revelateur/report-fonts/*"],
    "/api/cron/**": ["./src/server/revelateur/report-fonts/*"],
    "/test-signature/**": ["./src/server/revelateur/report-fonts/*"],
  },
  experimental: {
    // Going back to a CRM page seen less than 30 s ago shows it at once, without asking the server again.
    // Saving something (server action that revalidates) empties this memory, so one's own changes always show.
    staleTimes: { dynamic: 30 },
    // Documents are capped at 10 MB (see lib/validations/documents.ts); leave room for form overhead.
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Login intro video: file names carry a version (…-v3-…), so a new video gets a new name; browsers keep these for a year.
      { source: "/brand/intro/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  async redirects() {
    // Link printed in the NFC business card's QR code and chip. Temporary (307) on purpose: browsers don't cache it,
    // so the destination can change later without reprinting the cards.
    return [{ source: "/carte", destination: "/", permanent: false }];
  },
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
