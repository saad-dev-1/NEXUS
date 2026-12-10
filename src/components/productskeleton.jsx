// Placeholder cards shown while products load, so the layout doesn't jump.
export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-bg-tertiary" aria-hidden="true">
      <div className="aspect-square animate-pulse bg-bg-elevated" />
      <div className="flex flex-col gap-2 p-4">
        <div className="h-2.5 w-16 animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-full animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-bg-elevated" />
        <div className="mt-2 h-5 w-24 animate-pulse rounded bg-bg-elevated" />
      </div>
    </div>
  );
}

export default function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5" role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
