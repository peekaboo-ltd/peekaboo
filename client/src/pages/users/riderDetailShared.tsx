import Button from '@/components/inputs/Button';
import { DetailPageSkeleton } from '@/components/skeletons';
import { InternalPage } from '@/components/layout/InternalPage';

export const RiderDetailFallback = ({
  loading,
  message,
  backLabel,
  onBack,
}: {
  loading?: boolean;
  message: string;
  backLabel: string;
  onBack: () => void;
}) => {
  if (loading) {
    return (
      <DetailPageSkeleton label={message} />
    );
  }

  return (
    <InternalPage>
      <p className="text-sm text-(--muted)">{message}</p>
      <menu className="flex items-center gap-3">
        <Button type="button" onClick={onBack}>
          {backLabel}
        </Button>
      </menu>
    </InternalPage>
  );
};
