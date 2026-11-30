import React from 'react';
import { FileSearch } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#155E59] bg-[#155E59] text-white">
        <FileSearch className="h-4 w-4" strokeWidth={1.8} />
      </span>
      {!compact && (
        <span className="text-[13px] font-semibold tracking-[0.06em] text-[#202A2A] uppercase">
          RESEARCH GAP FINDER
        </span>
      )}
    </div>
  );
};
