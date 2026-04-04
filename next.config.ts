import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  
  // Enable source maps in production for better error tracking
  productionBrowserSourceMaps: true,

  // Empty turbopack config to silence Next.js 16 warning
  turbopack: {},
  
  webpack: (config, { dev, isServer }) => {
    // Enable source maps in both dev and production
    if (!dev) {
      config.devtool = 'source-map';
    }
    
    // Externalize database drivers for server-side only
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        'pg': 'commonjs pg',
        'mysql2': 'commonjs mysql2',
        'sqlite3': 'commonjs sqlite3',
        'sqlite': 'commonjs sqlite',
        'mongodb': 'commonjs mongodb',
        'aws-sdk': 'commonjs aws-sdk'
      });
    }
    
    return config;
  },
};

export default nextConfig;
