import React from 'react';

type BadgeTone = 'teal' | 'crimson' | 'neutral' | 'outline';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  teal: 'bg-[#EAF3F1] text-[#155E59] border-[#CBE0DC]',
  crimson: 'bg-[#F8EEEE] text-[#A84444] border-[#E7CFCF]',
  neutral: 'bg-[#F2F4F4] text-[#667575] border-[#DFE5E4]',
  outline: 'bg-white text-[#202A2A] border-[#DFE5E4]',
};

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
