import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  /* allowedDevOrigins: ["192.168.2.116"],*/
  experimental: {
    optimizePackageImports: [
      "@mantine/core",
      "@mantine/hooks",
      "@mantine/dates",
      "@mantine/notifications",
      "@tabler/icons-react",
    ],
  },
};

export default nextConfig;
