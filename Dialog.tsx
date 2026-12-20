import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface DialogProps {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}

export function Dialog({ title, description, children, onClose }: DialogProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ backgroundColor: 'var(--fl-backdrop)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-[24px] border p-6"
        style={{
          backgroundColor: 'var(--fl-surface)',
          borderColor: 'var(--fl-border)',
          color: 'var(--fl-text)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight">{title}</h2>
            {description && (
              <p
                className="mt-1.5 text-sm leading-relaxed"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="fl-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-transparent hover:border-[var(--fl-border-strong)] hover:bg-[var(--fl-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ color: 'var(--fl-text-muted)', outlineColor: 'var(--fl-accent)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
