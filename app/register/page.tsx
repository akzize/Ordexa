import { RegisterView } from '@/components/auth/RegisterView';
import { readSocialResult } from '@/lib/social-auth';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <RegisterView
      invitation={typeof params.invitation === 'string' ? params.invitation : undefined}
      socialResult={readSocialResult(params)}
    />
  );
}
