'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface PopoverProps {
  className?: string;
  children?: React.ReactNode;
}

const Popover = ({ className, children, ...props }: PopoverProps) => {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className={cn('relative inline-block', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      {open && (
        <div
          className={cn(
            'absolute z-50 w-64 rounded-md border border-jt-border bg-jt-surface shadow-lg p-1 mt-2 min-w-[8rem]',
          )}
        >
          <div
            className={cn(
              'relative p-1',
              'data-[side=top]:translate-y-2 data-[side=right]:translate-x-2 data-[side=bottom]:translate-y-2 data-[side=left]:translate-x-2',
            )}
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
};
Popover.displayName = 'Popover';

interface PopoverTriggerProps {
  className?: string;
  children?: React.ReactNode;
}

const PopoverTrigger = ({ className, children, ...props }: PopoverTriggerProps) => {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      {children}
    </div>
  );
};
PopoverTrigger.displayName = 'PopoverTrigger';

export { Popover, PopoverTrigger };