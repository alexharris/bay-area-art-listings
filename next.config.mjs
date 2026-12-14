/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'cdn.sanity.io',
            },
        ],
    },
    async headers() {
        return [
            {
                // The v2 map's tiles (one ~22 MB PMTiles file read by byte ranges), style
                // fonts and sprites. Public files are otherwise served with max-age=0, so
                // every visit re-requested every range. A day fresh, then a month served
                // from cache while it revalidates. If the file is rebuilt, pmtiles sees the
                // new ETag and reloads.
                source: '/v2/map/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=2592000',
                    },
                ],
            },
        ];
    },
    outputFileTracingIncludes: {
        '/api/generate-og': ['./src/app/api/generate-og/fonts/**'],
    },
};

export default nextConfig;
