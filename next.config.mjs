/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@prisma/client", "bcryptjs", "tesseract.js", "sharp"],
  // The medication scanner reads text with Tesseract: ship its engine and the Arabic/English
  // language data with that one serverless function (they are loaded from disk at runtime).
  outputFileTracingIncludes: {
    "/api/patient/medications/scan": ["./models/tessdata/**", "./node_modules/tesseract.js/**", "./node_modules/tesseract.js-core/**", "./node_modules/zlibjs/**", "./node_modules/bmp-js/**", "./node_modules/is-url/**", "./node_modules/node-fetch/**", "./node_modules/whatwg-url/**", "./node_modules/tr46/**", "./node_modules/webidl-conversions/**", "./node_modules/wasm-feature-detect/**", "./node_modules/regenerator-runtime/**", "./node_modules/is-electron/**", "./node_modules/idb-keyval/**"],
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};
export default nextConfig;
