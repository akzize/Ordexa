import { RegisterView } from '@/components/auth/RegisterView';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { invitation } = await searchParams;
  return <RegisterView invitation={typeof invitation === 'string' ? invitation : undefined} />;
}
