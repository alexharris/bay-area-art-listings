import { V2_PUBLIC } from './v2/lib/seo';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // The current site's /show pages aren't public; v2's are, once it launches
      disallow: ['/studio', '/dashboard', '/styleguide', '/list', ...(V2_PUBLIC ? [] : ['/show']), '/api'],
    },
    sitemap: 'https://artboard.info/sitemap.xml',
  };
}
