'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

interface SelectProps {
  className?: string;
  children?: React.ReactNode;
}

const Select = ({ className, children, ...rest }: SelectProps) => {
  return (
    <div
      className={cn(
        'relative w-full rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...rest}
    >
      <svg
        className="absolute right-2 top-1/2 -translate-y-1/2 size-4 opacity-50"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
      <span className="sr-only">Select component</span>
      {children}
    </div>
  );
};

Select.displayName = 'Select';

interface SelectTriggerProps {
  className?: string;
  children?: React.ReactNode;
}

const SelectTrigger = ({ className, children, ...rest }: SelectTriggerProps) => {
  return (
    <div
      className={cn(
        'flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...rest}
    >
      {children}
      <ChevronDown className="ml-2 size-4 opacity-50" />
    </div>
  );
};

SelectTrigger.displayName = 'SelectTrigger';

const SelectValue = ({ className, children, ...rest }: SelectProps) => {
  return (
    <div
      className={cn(
        'flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

SelectValue.displayName = 'SelectValue';

const SelectItem = ({ className, children, ...rest }: SelectProps) => {
  return (
    <div
      className={cn(
        'relative flex cursor-pointer select-none rounded-sm px-2 py-1.5 text-sm focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

SelectItem.displayName = 'SelectItem';

const SelectGroup = ({ className, children, ...rest }: SelectProps) => {
  return (
    <fieldset
      className={cn(
        'flex flex-col pl-8 py-2',
        className
      )}
      {...rest}
    >
      {children}
    </fieldset>
  );
};

SelectGroup.displayName = 'SelectGroup';

const SelectHeader = ({ className, children, ...rest }: SelectProps) => {
  return (
    <div
      className={cn(
        'flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm select-none',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

SelectHeader.displayName = 'SelectHeader';

const SelectFooter = ({ className, children, ...rest }: SelectProps) => {
  return (
    <div
      className={cn(
        'flex items-center justify-between rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm select-none',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

SelectFooter.displayName = 'SelectFooter';

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectGroup,
  SelectHeader,
  SelectFooter,
};