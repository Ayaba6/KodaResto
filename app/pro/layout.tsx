import { proMetadata } from '@/lib/pro-meta';

export const metadata = proMetadata;

export default function ProLayout({ children }: { children: React.ReactNode }) {
  return children;
}
