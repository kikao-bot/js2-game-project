/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:3000/api/:path*', // ส่งต่อไปที่ back-end พอร์ต 3000
      },
    ];
  },
};

module.exports = nextConfig;