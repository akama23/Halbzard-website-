/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Reusable helper to generate structured SEO tags for Halbzard dynamic routes.
 * Supports alternating hreflang properties for English (en) and Kurdish (ku).
 */
export function getMetadata(
  title: string,
  description: string,
  path: string,
  language: 'en' | 'ku'
) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://halbzard.com';
  const fullUrl = `${baseUrl}${path}`;
  const oppositeLang = language === 'en' ? 'ku' : 'en';
  
  // Format the path for the other language version
  const oppositePath = path.includes(`/${language}`)
    ? path.replace(`/${language}`, `/${oppositeLang}`)
    : `/${oppositeLang}${path}`;
  const oppositeUrl = `${baseUrl}${oppositePath}`;

  const cleanTitle = language === 'ku' 
    ? `${title} | هەڵبژارد - جلی ناوازە`
    : `${title} | Halbzard - Premium Apparel`;

  return {
    title: cleanTitle,
    description: description,
    alternates: {
      canonical: fullUrl,
      languages: {
        en: language === 'en' ? fullUrl : oppositeUrl,
        ku: language === 'ku' ? fullUrl : oppositeUrl,
        'x-default': `${baseUrl}/en`,
      },
    },
    openGraph: {
      title: cleanTitle,
      description: description,
      url: fullUrl,
      siteName: 'Halbzard',
      locale: language === 'ku' ? 'ku_IQ' : 'en_US',
      type: 'website',
      images: [
        {
          url: `${baseUrl}/assets/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: 'Halbzard Premium Clothing Store',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: cleanTitle,
      description: description,
      images: [`${baseUrl}/assets/og-image.jpg`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

/**
 * Technical blueprint configuration showing how a Next.js sitemap.ts should pull data
 * dynamically from Supabase and render Sitemap XML nodes.
 */
export const sitemapBlueprintCode = `
import { getFilteredProducts } from '@/lib/products';
import { supabaseAdmin } from '@/lib/supabase-admin';

export default async function sitemap() {
  const baseUrl = 'https://halbzard.com';

  // 1. Static Routes
  const staticPaths = ['', '/products', '/cart', '/checkout'];
  const languages = ['en', 'ku'];
  const staticEntries = [];

  for (const path of staticPaths) {
    for (const lang of languages) {
      staticEntries.push({
        url: \`\${baseUrl}/\${lang}\${path}\`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: path === '' ? 1.0 : 0.8,
      });
    }
  }

  // 2. Fetch all products from Supabase
  const { data: products } = await supabaseAdmin
    .from('products')
    .select('id, slug, updated_at')
    .eq('stock_quantity' > 0);

  const productEntries = (products || []).flatMap((product) => [
    {
      url: \`\${baseUrl}/en/products/\${product.id}\`,
      lastModified: new Date(product.updated_at),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: \`\${baseUrl}/ku/products/\${product.id}\`,
      lastModified: new Date(product.updated_at),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ]);

  // 3. Fetch all categories from Supabase
  const { data: categories } = await supabaseAdmin
    .from('categories')
    .select('id, slug');

  const categoryEntries = (categories || []).flatMap((cat) => [
    {
      url: \`\${baseUrl}/en/products?category=\${cat.id}\`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: \`\${baseUrl}/ku/products?category=\${cat.id}\`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
  ]);

  return [...staticEntries, ...productEntries, ...categoryEntries];
}
`;
