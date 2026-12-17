import Link from 'next/link';
import { StateView } from '@/components/ui/StateView';

export default function NotFound() {
  return (
    <StateView
      kind="empty"
      icon="?"
      title="Page not found"
      message="That page doesn't exist."
      action={<Link href="/">Back to markets</Link>}
    />
  );
}
