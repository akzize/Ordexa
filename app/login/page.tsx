import { LoginView } from '@/components/auth/LoginView';
import { readSocialResult } from '@/lib/social-auth';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <LoginView passwordChanged={params['password-changed'] !== undefined} socialResult={readSocialResult(params)} />
  );
}
