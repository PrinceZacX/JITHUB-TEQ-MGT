'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SheetProps {
  className?: string;
  children?: React.ReactNode;
}

const Sheet = ({ className, children, ...props }: SheetProps) => {
  const [open, setOpen] = React.useState(false);

  return (
    <div
      className={cn('relative', open && 'data-[state=open]:flex data-[state=closed]:hidden', className)}
      {...props}
    >
      {open && (
        <div
          className={cn(
            'hidden fixed inset-0 z-50 items-end sm:items-center',
            'bg-jt-surface/90 backdrop-blur-sm',
            'rounded-lg border border-jt-border shadow-lg max-w-md w-full',
          )}
        >
          <div className="relative">
            <button
              className="absolute right-2 top-2 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </button>
            <div className="relative z-50 w-full max-w-lg rounded-lg border border-jt-border bg-jt-surface shadow-lg p-6">
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

Sheet.displayName = 'Sheet';

const SheetTrigger = 'button';

const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative z-50 w-full max-w-lg rounded-lg border border-jt-border bg-jt-surface shadow-lg p-6',
        className
      )} {...props}>
      {children}
    </div>
  );
});

SheetContent.displayName = 'SheetContent';

const SheetHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-1.5 text-center sm:text-left', className)} {...props}
    />
  );
});

SheetHeader.displayName = 'SheetHeader';

const SheetFooter = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-4', className)} {...props}
    />
  );
});

SheetFooter.displayName = 'SheetFooter';

const SheetTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => {
  return (
    <h3
      ref={ref}
      className={cn('text-lg font-semibold leading-none tracking-tight', className)} {...props}
    />
  );
});

SheetTitle.displayName = 'SheetTitle';

const SheetDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('text-sm text-muted-foreground', className)} {...props}
    />
  );
});

SheetDescription.displayName = 'SheetDescription';

export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};