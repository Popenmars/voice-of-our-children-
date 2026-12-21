import os from "node:os";
import type { NextConfig } from "next";

const hostname = os.hostname().toLowerCase();

const localAddresses = Object.values(os.networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address && !address.internal)
  .flatMap((address) => {
    const isIpv6 = address.family === "IPv6";
    return [address.address, ...(isIpv6 ? [`[${address.address}]`] : [])];
  });

const allowedDevOrigins = Array.from(
  new Set([
    "192.168.*.*",
    "10.*.*.*",
    "172.*.*.*",
    "169.254.*.*",
    "*.local",
    hostname,
    `${hostname}.local`,
    ...localAddresses,
  ]),
);

const nextConfig: NextConfig = {
  allowedDevOrigins,
  experimental: {
    serverActions: {
      bodySizeLimit: "40mb",
    },
  },
  serverExternalPackages: ["@prisma/adapter-pg", "pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=(self)",
          },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
    ];
  },
};

export default nextConfig;
