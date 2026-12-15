import { ResetPasswordView } from '@/components/auth/ResetPasswordView';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token, email } = await searchParams;
  return (
    <ResetPasswordView
      token={typeof token === 'string' ? token : undefined}
      email={typeof email === 'string' ? email : undefined}
    />
  );
}
