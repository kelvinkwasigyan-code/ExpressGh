import type { MetadataRoute } from 'next';

const SITE_URL = 'https://xpressdatagh.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/dagodzoisxpressdataghadmin',
          '/agent/dashboard',
          '/buy',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
