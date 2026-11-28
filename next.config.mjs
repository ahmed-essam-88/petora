/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: true, experimental: { outputFileTracingIncludes: { "/**": ["./migrations/**/*"] } }, poweredByHeader: false, typescript: { ignoreBuildErrors: false }, eslint: { ignoreDuringBuilds: true } };
export default nextConfig;
