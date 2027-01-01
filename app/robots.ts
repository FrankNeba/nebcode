import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/courses', '/past-papers', '/mcq', '/paper2', '/paper3', '/pricing', '/contact', '/ambassador'],
        disallow: [
          '/dashboard/',
          '/admin/',
          '/api/',
          '/auth/forgot-password',
          '/auth/reset-password',
          '/auth/verify-email',
          '/editor',
          '/mysql-lab',
        ],
      },
    ],
    host: 'https://nebcode.ngwafrank.com',
    sitemap: 'https://nebcode.ngwafrank.com/sitemap.xml',
  };
}
