/** @type {import('next').NextConfig} */
// The redesigned DentalNisaa site is plain HTML in /public.
// Next.js stays only to run the booking connector at /api/book, which forwards
// bookings to the clinic's Google Sheet (BOOKING_WEBHOOK_URL on Vercel).
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    // addresses from the previous version of the site, so old links and Google results still land somewhere useful
    return [
      { source: "/index", destination: "/", permanent: true },
      { source: "/about", destination: "/clinic", permanent: true },
      { source: "/booking", destination: "/book", permanent: true },
      { source: "/book/confirmation", destination: "/book", permanent: true },
      { source: "/blog", destination: "/guides", permanent: true },
      { source: "/blog/:slug", destination: "/guides/:slug", permanent: true },
      { source: "/gallery", destination: "/clinic", permanent: true },
      { source: "/privacy", destination: "/contact", permanent: true },
    ];
  },
  async rewrites() {
    return {
      // the home page
      beforeFiles: [{ source: "/", destination: "/index.html" }],
      // clean addresses: /doctors serves doctors.html, /treatments/root-canal-treatment serves its .html page
      fallback: [{ source: "/:path*", destination: "/:path*.html" }],
    };
  },
};

module.exports = nextConfig;
