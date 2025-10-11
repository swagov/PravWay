export async function GET() {
  const robotsTxt = `# robots.txt for pravovoi-vyhod.ru

User-agent: *
Allow: /
Allow: /services
Allow: /team
Allow: /cases
Allow: /blog
Allow: /contacts

# Запретить индексацию служебных страниц
Disallow: /cabinet/
Disallow: /admin/
Disallow: /api/
Disallow: /auth/
Disallow: /_next/
Disallow: /static/

# Sitemap
Sitemap: ${process.env.NEXT_PUBLIC_SITE_URL}/sitemap.xml
`;

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
    },
  });
}
