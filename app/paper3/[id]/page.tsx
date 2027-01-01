import type { Metadata } from 'next';
import Paper3DetailClient from './paper3-detail-client';

async function fetchPaper3(id: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://nebcodeback.ngwafrank.com';
  for (const base of [apiUrl, 'https://nebcodeback.ngwafrank.com']) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${base}/api/v1/paper3/papers/${id}/`, {
        signal: controller.signal,
        next: { revalidate: 3600 },
      });
      clearTimeout(t);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
  }
  return null;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const paper = await fetchPaper3(params.id);
  if (!paper) {
    return {
      title: 'GCE Paper 3 Practical',
      description: 'Practice Cameroon GCE A/L ICT & Computer Science Paper 3 practicals on Nebcode.',
    };
  }
  const title = `${paper.name} (${paper.year})`;
  const description =
    paper.description ||
    `Practice ${paper.subject_display} Paper 3 (${paper.year}) practical tasks with live MySQL & C execution on Nebcode.`;

  return {
    title,
    description,
    alternates: { canonical: `https://nebcode.ngwafrank.com/paper3/${params.id}` },
    openGraph: {
      title: `${title} | Nebcode`,
      description,
      url: `https://nebcode.ngwafrank.com/paper3/${params.id}`,
      type: 'article',
    },
  };
}

export default async function Paper3DetailPage({ params }: { params: { id: string } }) {
  const initialPaper = await fetchPaper3(params.id);
  return <Paper3DetailClient initialPaper={initialPaper} />;
}
