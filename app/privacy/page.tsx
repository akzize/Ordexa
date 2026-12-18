import type { Metadata } from 'next';
import { PrivacyView } from '@/components/auth/PrivacyView';

export const metadata: Metadata = { title: 'Privacy — Ordexa' };

export default function PrivacyPage() {
  return <PrivacyView />;
}
