import { TaskPageView } from '@/components/TaskPageView';

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  return <TaskPageView taskKey={decodeURIComponent(key)} />;
}
