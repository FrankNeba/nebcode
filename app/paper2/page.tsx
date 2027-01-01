import { Suspense } from 'react';
import { Metadata } from 'next';
import Paper2Client from './paper2-client';

export const metadata: Metadata = {
  title: 'GCE Paper 2 Past Papers & AI Marking | Nebcode',
  description:
    'Browse GCE A/L ICT and Computer Science Paper 2 questions by year and topic. Answer sub-questions by typing or snapping a photo for instant GPT-4o-mini marking.',
  alternates: {
    canonical: 'https://nebcode.ngwafrank.com/paper2',
  },
};

export default function Paper2Page() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-12 text-gray-400 text-sm">Loading Paper 2...</div>}>
      <Paper2Client />
    </Suspense>
  );
}
