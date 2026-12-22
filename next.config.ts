// next.config.ts — Phase 3 baseline + Phase 4 D-32 defense-in-depth headers()
import bundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Phase 4: belt-and-suspenders X-Robots-Tag for non-prod environments.
// Vercel already sets X-Robots-Tag: noindex on *.vercel.app preview URLs by
// default; this also covers the case where a custom preview subdomain is
// added later (e.g. staging.pansarini.tech) — T-04-24.
const isProduction = process.env.VERCEL_ENV === 'production';

// PHASE 5: do not enable experimental.viewTransition.
// Manual document.startViewTransition() in src/components/shared/theme-toggle.tsx
// (CONTEXT D-01..D-05) would be interrupted by React's <ViewTransition> component
// if this flag were on. See .planning/phases/05-hardening-optional-post-launch/
// 05-RESEARCH.md §Pitfall 1 (and react.dev/reference/react/ViewTransition).
const GARIMPO_URL = 'https://app.pansarini.dev';

// Their images are still served from /client-previews on this site, so keep that route.
const GARIMPO_PREVIEWS = [
  'brothers-auto-center',
  'casa-mora',
  'crossfit-bahamut',
  'docuras-dcleo',
  'estudio-caju',
  'fono-walace-souza',
  'gabriela-minutti',
  'impacto-training-club',
  'milfit-importados',
  'modelo-odonto',
  'my-nail',
  'odonto-castro',
  'planer-fit',
  'sos-pulmao',
  'velozo-psicologia',
];

const nextConfig: NextConfig = {
  // Phase 1 baseline preserved — no images.remotePatterns needed (all images are
  // local static imports through next/image), no experimental flags.
  async redirects() {
    return [
      // Canonical host: production *.vercel.app → custom domain (GSC Change of Address).
      // Preview deployments (*.vercel.app with hash suffix) are intentionally NOT redirected.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'pansarinitech.vercel.app' }],
        destination: 'https://pansarini.dev/:path*',
        permanent: true,
      },
      // Only the entry point: /admin/leads stays reachable for the records left in the old CRM.
      { source: '/admin', destination: GARIMPO_URL, permanent: false },
      {
        source: `/preview/:slug(${GARIMPO_PREVIEWS.join('|')})`,
        destination: `${GARIMPO_URL}/p/:slug`,
        permanent: false,
      },
      // Remove dates from blog post slugs (date-suffixed slugs are legacy)
      {
        source: '/blog/ai-in-development-20260612',
        destination: '/blog/ai-in-development',
        permanent: true,
      },
      {
        source: '/blog/ai-workspace-jean-opencode-20250625',
        destination: '/blog/ai-workspace-jean-opencode',
        permanent: true,
      },
      {
        source: '/blog/nextjs-react-frontend-20260515',
        destination: '/blog/nextjs-react-frontend',
        permanent: true,
      },
      {
        source: '/blog/personal-projects-open-source-20260616',
        destination: '/blog/navigating-personal-open-source',
        permanent: true,
      },
      {
        source: '/blog/personal-projects-open-source-20260621',
        destination: '/blog/personal-projects-open-source',
        permanent: true,
      },
      {
        source: '/blog/software-engineering-career-20260516',
        destination: '/blog/software-engineering-career',
        permanent: true,
      },
    ];
  },
  async headers() {
    // A header instead of a robots.txt Disallow: Google has to fetch the URL to see the noindex.
    const previewHeaders = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }];
    return [
      ...(isProduction
        ? []
        : [
            {
              source: '/:path*',
              headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
            },
          ]),
      // Last on purpose: for the same header key the last matching rule wins, so
      // previews keep noarchive outside production too.
      { source: '/preview/:path*', headers: previewHeaders },
      {
        source: '/client-previews/:path*',
        // The sandboxed preview frame has an opaque origin, so its module scripts and fonts
        // are cross-origin requests even though they come from this host.
        headers: [...previewHeaders, { key: 'Access-Control-Allow-Origin', value: '*' }],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
    ];
  },
  // The proposal renderer reads its fonts from disk at request time, which the tracer cannot see.
  outputFileTracingIncludes: { '/api/leads/**': ['./src/lib/proposals/fonts/**'] },
  experimental: {
    // Room for a 4 MB record PDF plus the form fields; Vercel caps request bodies at 4.5 MB anyway.
    serverActions: { bodySizeLimit: '5mb' },
  },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
