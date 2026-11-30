import React from 'react';
import { X } from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useWorkspace();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'border-[#A84444] bg-[#F8EEEE] text-[#A84444]'
            : toast.type === 'success'
            ? 'border-[#155E59] bg-[#EAF3F1] text-[#155E59]'
            : 'border-[#DFE5E4] bg-white text-[#202A2A]';

        return (
          <div
            key={toast.id}
            className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-[13px] ${tone}`}
          >
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
