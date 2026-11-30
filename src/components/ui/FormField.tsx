import React from 'react';

export const inputBaseClass =
  'w-full rounded border border-[#DFE5E4] bg-white px-3 py-2 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:outline-none focus:ring-1 focus:ring-[#155E59] disabled:bg-[#F7F8F8] disabled:text-[#667575]';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className = '',
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="block text-[12px] font-medium text-[#202A2A]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#A84444]">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-[#667575]">{hint}</p>}
      {error && (
        <p className="text-[11px] font-medium text-[#A84444]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
