import { Metadata } from 'next';
import Paper3Client from './paper3-client';

export const metadata: Metadata = {
  title: 'GCE Paper 3 Practical Past Papers | Nebcode',
  description:
    'Practice Cameroon GCE A/L Computer Science and ICT Paper 3 practicals: MySQL Databases, Excel Spreadsheets, and ANSI C Programming with live execution and instant feedback.',
  alternates: {
    canonical: 'https://nebcode.ngwafrank.com/paper3',
  },
};

export default function Paper3Page() {
  return <Paper3Client />;
}
