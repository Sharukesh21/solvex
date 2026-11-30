'use client';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse ${className}`}
      style={{
        background: 'var(--dp-color-surface)',
        borderRadius: 'var(--dp-radius-surface)',
        boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.7), inset -2px -2px 4px rgba(56,49,57,0.06)',
      }}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 max-w-6xl animate-pulse">
      <div
        className="h-40"
        style={{
          background: 'var(--dp-color-surface)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: 'inset 2px 2px 6px rgba(255,255,255,0.8), inset -2px -2px 6px rgba(56,49,57,0.08)',
        }}
      />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-28"
            style={{
              background: 'var(--dp-color-surface)',
              borderRadius: 'var(--dp-radius-surface)',
              boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.8), inset -2px -2px 4px rgba(56,49,57,0.06)',
            }}
          />
        ))}
      </div>
      <div
        className="h-64"
        style={{
          background: 'var(--dp-color-surface)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: 'inset 2px 2px 6px rgba(255,255,255,0.8), inset -2px -2px 6px rgba(56,49,57,0.08)',
        }}
      />
    </div>
  );
}
