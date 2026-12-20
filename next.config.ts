import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep native SQLite driver external so Next.js does not bundle its binary addon.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
