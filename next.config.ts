import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // Shown at devsrec.com/devfest: the main website passes these addresses on to this project.
  basePath: "/devfest",
  // The old addresses on devfestrec.vercel.app.
  redirects: async () => [
    { source: "/", destination: "/devfest", basePath: false, permanent: false },
    { source: "/events/:slug", destination: "/devfest/events/:slug", basePath: false, permanent: false },
  ],
};

export default config;
