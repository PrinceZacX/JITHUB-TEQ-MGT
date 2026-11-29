'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastAction = React.ComponentPropsWithoutRef<'button'>;

interface ToastProps {
  className?: string;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  duration?: number;
}

const ToastProvider = ({ children, ...props }: { children: React.ReactNode }) => {
  return <div {...props}>{children}</div>;
};
ToastProvider.displayName = 'ToastProvider';

const ToastViewport = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('fixed top-0 right-0 z-50 p-4', className)} {...props}>
    </div>
  );
});
ToastViewport.displayName = 'ToastViewport';

const ToastClose = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<'button'>
>(({ className, ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn('inline-flex items-center justify-center rounded-md p-1 text-red-500', className)} {...props}>
      <X className="size-4" />
    </button>
  );
});
ToastClose.displayName = 'ToastClose';

const Toast = React.forwardRef<
  HTMLDivElement,
  ToastProps
>(({ className, title, description, action, duration = 5000, ...props }, ref) => {
  const [open, setOpen] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setOpen(false), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  return (
    <div
      ref={ref}
      className={cn(
        'relative flex items-center gap-4 px-3 py-2 text-sm shadow-lg border border-jt-border bg-jt-surface transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)]',
        className
      )}
      {...props}
    >
      {open && (
        <div className="flex flex-col gap-1">
          {title && <div className="font-semibold">{title}</div>}
          {description && (
            <div className="text-sm text-muted-foreground">{description}</div>
          )}
        </div>
      )}
      {action && <div className="ml-auto">{action}</div>}
      <ToastClose />
    </div>
  );
});
Toast.displayName = 'Toast';

export { ToastProvider, ToastViewport, Toast, ToastClose };