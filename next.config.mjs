/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    "@prisma/client",
    "prisma",
    "archiver",
    "adm-zip",
    "bullmq",
    "ioredis",
  ],
};

export default nextConfig;
