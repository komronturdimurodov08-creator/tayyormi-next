import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF kutubxonasi (pdfjs) Node'ning o'zida yuklanadi — bundler unga tegmaydi
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  images: {
    // Login va bosh sahifa fon rasmlari quality={90} bilan ishlatiladi
    qualities: [75, 90],
  },
  experimental: {
    serverActions: {
      // Material fayllari server action orqali yuklanadi (standart chegara 1 MB)
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;
