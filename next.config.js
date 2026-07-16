/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'service.worknnect.com' },
      { protocol: 'https', hostname: 'images.alphacoders.com' },
      { protocol: 'https', hostname: 'images2.alphacoders.com' },
      { protocol: 'https', hostname: 'images3.alphacoders.com' },
      { protocol: 'https', hostname: 'images4.alphacoders.com' },
      { protocol: 'https', hostname: 'images5.alphacoders.com' },
      { protocol: 'https', hostname: 'images6.alphacoders.com' },
    ],
  },
  // Os arquivos .bmd/.ozj/.ozt do cliente MU (Data/Player e Data/Item) ficam na
  // VPS Windows (C:\takumi\CLIENT\Data\...), não neste repositório. Se
  // MU_DATA_ORIGIN estiver definido (ex.: um Nginx/servidor de arquivos que
  // aponta pro share da VPS), fazemos proxy pra lá. Sem a env var, as
  // requisições caem no fallback estático de public/data/Player e
  // public/data/Item (útil pra dev local depois de copiar alguns arquivos).
  async rewrites() {
    const dataOrigin = process.env.MU_DATA_ORIGIN;
    if (!dataOrigin) return [];

    return [
      { source: '/data/Player/:path*', destination: `${dataOrigin}/Player/:path*` },
      { source: '/data/Item/:path*', destination: `${dataOrigin}/Item/:path*` },
    ];
  },
};
module.exports = nextConfig;
