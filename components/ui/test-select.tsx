'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const A = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('relative w-full rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50', className)}
    {...props}
  >
    {children}
  </div>
));
A.displayName = 'A';

const B = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('relative w-full rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50', className)}
    {...props}
  >
    {children}
  </div>
));
B.displayName = 'B';

export { A, B };