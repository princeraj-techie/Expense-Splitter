import clsx from 'clsx';
import { useState } from 'react';
import { UseFormRegisterReturn } from 'react-hook-form';
import { FieldWrapper, FieldWrapperPassThroughProps } from './FieldWrapper';

type InputFieldProps = FieldWrapperPassThroughProps & {
  type?: 'text' | 'email' | 'password' | 'number';
  className?: string;
  placeholder?: string;
  registration: Partial<UseFormRegisterReturn>;
  disabled?: boolean;
  autoComplete?: string;
};

export const InputField = (props: InputFieldProps) => {
  const {
    type = 'text',
    label,
    className,
    registration,
    error,
    placeholder,
    disabled = false,
    autoComplete,
  } = props;
  const [show, setShow] = useState(false);

  return (
    <FieldWrapper label={label} error={error}>
      <div className="relative">
        <input
          type={type === 'password' && show ? 'text' : type}
          className={clsx(
            'w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-slate-900',
            error?.message && 'border-red-500',
            className,
          )}
          placeholder={placeholder ?? label}
          disabled={disabled}
          autoComplete={autoComplete}
          {...registration}
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShow((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500"
          >
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
    </FieldWrapper>
  );
};
