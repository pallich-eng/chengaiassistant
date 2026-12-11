// Firebase project whose sign-in helper pages are served through this site (see lib/firebase.ts).
const FIREBASE_AUTH_HOST = 'chengaiassistant-cae37.firebaseapp.com'

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // Google/GitHub sign-in pages run on the site's own domain, so phones and browsers that
  // isolate third-party storage (Safari, Chrome on Android, in-app browsers) keep the sign-in state.
  async rewrites() {
    return [
      { source: '/__/auth/:path*', destination: `https://${FIREBASE_AUTH_HOST}/__/auth/:path*` },
      { source: '/__/firebase/:path*', destination: `https://${FIREBASE_AUTH_HOST}/__/firebase/:path*` },
    ]
  },
}

export default nextConfig
