import type { Metadata } from 'next';
import Paper2DetailClient from './paper2-detail-client';

async function fetchPaper2(id: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://nebcodeback.ngwafrank.com';
  for (const base of [apiUrl, 'https://nebcodeback.ngwafrank.com']) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${base}/api/v1/paper2/papers/${id}/`, {
        signal: controller.signal,
        next: { revalidate: 3600 },
      });
      clearTimeout(t);
      if (res.ok) return await res.json();
    } catch {
      // try fallback
    }
  }
  return null;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const paper = await fetchPaper2(params.id);
  if (!paper) {
    return {
      title: 'GCE Paper 2 Past Questions',
      description: 'Practice Cameroon GCE A/L ICT & Computer Science Paper 2 past questions on Nebcode.',
    };
  }

  const title = `${paper.name} (${paper.year})`;
  const description =
    paper.description ||
    `Practice ${paper.subject_display || 'GCE'} Paper 2 (${paper.year}) past questions with instant marking and feedback on Nebcode.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://nebcode.ngwafrank.com/paper2/${params.id}`,
    },
    openGraph: {
      title: `${title} | Nebcode`,
      description,
      url: `https://nebcode.ngwafrank.com/paper2/${params.id}`,
      type: 'article',
    },
  };
}

export default async function Paper2DetailPage({ params }: { params: { id: string } }) {
  const initialPaper = await fetchPaper2(params.id);

  const jsonLd = initialPaper
    ? {
        '@context': 'https://schema.org',
        '@type': 'Quiz',
        name: initialPaper.name,
        description: initialPaper.description || `${initialPaper.subject_display} Paper 2 (${initialPaper.year})`,
        educationalLevel: 'Advanced Level',
        about: initialPaper.subject_display || 'Computer Science / ICT',
        isAccessibleForFree: Boolean(initialPaper.is_free_access),
        provider: {
          '@type': 'EducationalOrganization',
          name: 'Nebcode',
          url: 'https://nebcode.ngwafrank.com',
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <Paper2DetailClient initialPaper={initialPaper} />
    </>
  );
}
