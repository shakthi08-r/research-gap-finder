import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  secondaryAction,
}) => {
  return (
    <div className="rounded-md border border-[#DFE5E4] bg-white px-6 py-10 text-center">
      <h3 className="text-[15px] font-medium text-[#202A2A]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-[13px] text-[#667575]">{description}</p>
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};
