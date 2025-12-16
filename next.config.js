/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Allow loading images from Unsplash (for mocks) and local domain
    domains: ['images.unsplash.com', 'voltzy.lol', 'localhost'],
  },
}

module.exports = nextConfig