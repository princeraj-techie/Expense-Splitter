import clsx from 'clsx';
import * as React from 'react';
import { FieldError } from 'react-hook-form';

type FieldWrapperProps = {
  label?: string;
  className?: string;
  children: React.ReactNode;
  error?: FieldError;
  description?: string;
};

export type FieldWrapperPassThroughProps = Omit<FieldWrapperProps, 'className' | 'children'>;

export const FieldWrapper = (props: FieldWrapperProps) => {
  const { label, className, error, children } = props;
  return (
    <div className="mb-1 input-box">
      {label ? <label className={clsx('block text-sm font-medium text-slate-700 mb-1', className)}>{label}</label> : null}
      {children}
      {error?.message ? <p className="mt-1 text-sm text-red-600">{error.message}</p> : null}
    </div>
  );
};
