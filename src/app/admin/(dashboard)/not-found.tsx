import { ErrorStateView } from '@/components/shared/error-state-view';

export default function AdminNotFoundPage() {
  return (
    <ErrorStateView
      variant="404"
      embedded
      description="This Staff CMS screen or record could not be found. It may have been removed or moved to another section."
    />
  );
}
