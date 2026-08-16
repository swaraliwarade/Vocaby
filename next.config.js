/** @type {import('next').NextConfig} */
const nextConfig = {
  // StrictMode double-invokes state updaters; Vocaby's store updaters mutate state
  // and persist to localStorage, so we keep it off to avoid double-applied side effects.
  reactStrictMode: false,
  webpack: (config, { dev }) => {
    // Dev mode defaults to eval-based source maps, which a strict Content Security
    // Policy (browser extension / embedded webview) blocks. Use non-eval source maps
    // so the app works even under a CSP that forbids 'unsafe-eval'.
    if (dev) config.devtool = 'inline-source-map';
    return config;
  },
};

module.exports = nextConfig;
