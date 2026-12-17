import { AlertTriangle, WifiOff } from 'lucide-react';
import type { ApiError } from '@/lib/types';
import Button from './Button';

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  compact?: boolean;
}

export default function ErrorState({ error, onRetry, title = 'Something went wrong', compact = false }: ErrorStateProps) {
  const offline = error instanceof Error && 'offline' in error && (error as ApiError).offline;
  const message =
    error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
  const Icon = offline ? WifiOff : AlertTriangle;

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 text-center ${
        compact ? 'p-4' : 'p-8'
      }`}
      role="alert"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100">
        <Icon className="h-5 w-5 text-rose-600" />
      </div>
      <p className="mt-3 text-sm font-semibold text-rose-900">
        {offline ? 'Backend offline' : title}
      </p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-rose-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
