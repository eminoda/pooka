import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: [
    '@pooka/protocol',
    '@pooka/document-core',
    '@pooka/agent-core',
    '@pooka/ai-ui',
    '@pooka/capability-core',
    '@pooka/renderer-react',
    '@pooka/runtime-core',
    '@pooka/tool-core',
  ],
}

export default nextConfig
