/** @type {import('next').NextConfig} */
const nextConfig = {
  // StrictMode double-invokes state updaters; Vocaby's store updaters mutate state
  // and persist to localStorage, so we keep it off to avoid double-applied side effects.
  reactStrictMode: false,
};

module.exports = nextConfig;
