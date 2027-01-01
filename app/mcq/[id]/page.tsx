import type { Metadata } from 'next';
import MCQPaperTestClient from './mcq-test-client';

async function fetchMCQPaper(id: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://nebcodeback.ngwafrank.com';
  for (const base of [apiUrl, 'https://nebcodeback.ngwafrank.com']) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${base}/api/v1/mcq/papers/${id}/`, {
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
  const paper = await fetchMCQPaper(params.id);
  if (!paper) {
    return {
      title: 'GCE Paper 1 MCQ Past Paper',
      description: 'Practice Cameroon GCE Computer Science & ICT Paper 1 MCQ past questions on Nebcode.',
    };
  }

  const title = `${paper.name} (${paper.year})`;
  const description =
    paper.description ||
    `Practice ${paper.name} (${paper.year}) 50-question Paper 1 MCQ exam with instant grading and explanations on Nebcode.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://nebcode.ngwafrank.com/mcq/${params.id}`,
    },
    openGraph: {
      title: `${title} | Nebcode`,
      description,
      url: `https://nebcode.ngwafrank.com/mcq/${params.id}`,
      type: 'article',
    },
  };
}

export default async function MCQPaperDetailPage({ params }: { params: { id: string } }) {
  const paper = await fetchMCQPaper(params.id);

  const jsonLd = paper
    ? {
        '@context': 'https://schema.org',
        '@type': 'Quiz',
        name: `${paper.name} (${paper.year})`,
        description: paper.description || `GCE Paper 1 MCQ Exam (${paper.year})`,
        educationalLevel: 'Advanced Level',
        isAccessibleForFree: Boolean(paper.is_free),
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
      <MCQPaperTestClient />
    </>
  );
}
