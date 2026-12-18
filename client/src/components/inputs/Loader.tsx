import { Skeleton } from '@/components/ui/skeleton';
import { FormSkeleton } from '@/components/skeletons';

interface SkeletonLoaderProps {
  type?: 'text' | 'avatar' | 'button' | 'card' | 'table' | 'input';
  width?: string;
  height?: string;
}

const DEFAULT_SIZE: Record<NonNullable<SkeletonLoaderProps['type']>, { width: string; height: string }> = {
  text: { width: '70%', height: '0.75rem' },
  avatar: { width: '2rem', height: '2rem' },
  button: { width: '6rem', height: 'var(--control-md)' },
  card: { width: '100%', height: '6rem' },
  table: { width: '100%', height: '12rem' },
  input: { width: '100%', height: 'var(--control-md)' },
};

/**
 * Older call sites size a skeleton by type. Widths are fixed rather than
 * random so rows don't change length on every render.
 */
export const SkeletonLoader = ({ type = 'text', width, height }: SkeletonLoaderProps) => {
  const size = DEFAULT_SIZE[type];
  return (
    <Skeleton
      className={type === 'avatar' ? 'rounded-full' : undefined}
      style={{ width: width ?? size.width, height: height ?? size.height }}
    />
  );
};

export const FormSkeletonLoader = () => <FormSkeleton fields={10} />;
