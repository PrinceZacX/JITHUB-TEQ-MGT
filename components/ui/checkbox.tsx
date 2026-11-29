'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, ...props }, ref) => {
    return (
      <label className={cn('flex items-center cursor-pointer select-none', className)}>
        <input
          type="checkbox"
          ref={ref}
          className="peer h-4 w-4 shrink-0 rounded-sm border border-ring text-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
          {...props}
        />
        <Check className="pointer-events-none size-full absolute left-2 top-1/2 -translate-y-1/2 opacity-0 peer-data-[state=checked]:opacity-100 transition-opacity" />
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
