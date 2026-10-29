'use client';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-gray-200 dark:bg-gray-700 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 max-w-6xl animate-pulse">
      <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-700" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-gray-200 dark:bg-gray-700" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-700" />
    </div>
  );
}
