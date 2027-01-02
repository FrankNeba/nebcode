import { MetadataRoute } from 'next';

async function fetchJsonList(path: string): Promise<any[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://nebcodeback.ngwafrank.com';
  for (const endpoint of [apiUrl, 'https://nebcodeback.ngwafrank.com']) {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${endpoint}${path}`, {
        signal: controller.signal,
        next: { revalidate: 3600 },
      });
      clearTimeout(id);
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data) ? data : data?.results || [];
      }
    } catch {
      // Try fallback endpoint
    }
  }
  return [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://nebcode.ngwafrank.com';

  const routes = [
    '',
    '/courses',
    '/past-papers',
    '/mcq',
    '/paper2',
    '/paper3',
    '/web-lab',
    '/excel-lab',
    '/access-lab',
    '/pricing',
    '/contact',
    '/ambassador',
  ];

  const highFreq = new Set(['', '/courses', '/past-papers', '/mcq', '/paper2', '/paper3']);

  const staticUrls: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: highFreq.has(route) ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : highFreq.has(route) ? 0.9 : 0.7,
  }));

  const [courses, mcqPapers, paper2Papers, paper3Papers] = await Promise.all([
    fetchJsonList('/api/v1/courses/'),
    fetchJsonList('/api/v1/mcq/papers/'),
    fetchJsonList('/api/v1/paper2/papers/'),
    fetchJsonList('/api/v1/paper3/papers/'),
  ]);

  const courseUrls: MetadataRoute.Sitemap = courses.map((course: any) => ({
    url: `${baseUrl}/courses/${course.slug || course.id}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const mcqUrls: MetadataRoute.Sitemap = mcqPapers.map((p: any) => ({
    url: `${baseUrl}/mcq/${p.slug || p.id}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const paper2Urls: MetadataRoute.Sitemap = paper2Papers.map((p: any) => ({
    url: `${baseUrl}/paper2/${p.slug || p.id}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const paper3Urls: MetadataRoute.Sitemap = paper3Papers.map((p: any) => ({
    url: `${baseUrl}/paper3/${p.slug || p.id}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  return [...staticUrls, ...courseUrls, ...mcqUrls, ...paper2Urls, ...paper3Urls];
}
