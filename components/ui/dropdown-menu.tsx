'use client';

import * as React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DropdownMenuProps {
  className?: string;
  children?: React.ReactNode;
}

const DropdownMenu = ({ className, children, ...props }: DropdownMenuProps) => {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className={cn('relative inline-block', className)}
      onClick={() => setOpen(!open)}
      {...props}
    >
      <div
        className={cn(
          'inline-flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        )}
      >
        <span className="sr-only">Open dropdown menu</span>
      </div>

      {open && (
        <div
          className={cn(
            'absolute right-0 mt-2 w-56 rounded-md border border-jt-border bg-jt-surface shadow-lg p-1 min-w-[8rem]',
          )}
        >
          <div
            className={cn(
              'relative p-1',
              'data-[side=top]:translate-y-2 data-[side=right]:translate-x-2 data-[side=bottom]:translate-y-2 data-[side=left]:translate-x-2',
            )}
          >
            {/* Menu items would go here */}
          </div>
        </div>
      )}
    </div>
  );
};

DropdownMenu.displayName = 'DropdownMenu';

interface DropdownMenuTriggerProps {
  className?: string;
  children?: React.ReactNode;
}

const DropdownMenuTrigger = ({ className, children, ...props }: DropdownMenuTriggerProps) => {
  const [open, setOpen] = React.useState(false);
  return (
    <button
      className={cn(
        'inline-flex items-center rounded-md border border-jt-border bg-jt-surface px-2 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
      )}
      onClick={() => setOpen(!open)}
      {...props}
    >
      <span className="sr-only">Open dropdown menu</span>
    </button>
  );
};
DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';

const DropdownMenuContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'
>>(({ className, children, ...props }, ref) => {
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
DropdownMenuContent.displayName = 'DropdownMenuContent';

interface DropdownMenuItemProps {
  className?: string;
}

const DropdownMenuItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { checked?: boolean }
>(({ className, children, checked, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative flex cursor-pointer shrink-0 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )} {...props}>
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <Check className="size-4" />
      </span>
      {children}
    </div>
  );
});
DropdownMenuItem.displayName = 'DropdownMenuItem';

interface DropdownMenuSeparatorProps {
  className?: string;
}

const DropdownMenuSeparator = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { className?: string }
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('-mx-1 h-px bg-border', className)} {...props} />
  );
});
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

interface DropdownMenuLabelProps {
  className?: string;
}

const DropdownMenuLabel = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { className?: string }
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('px-2 py-1.5 text-sm font-semibold', className)} {...props} />
  );
});
DropdownMenuLabel.displayName = 'DropdownMenuLabel';

interface DropdownMenuCheckboxItemProps {
  className?: string;
  checked?: boolean;
}

const DropdownMenuCheckboxItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { checked?: boolean }
>(({ className, children, checked, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative flex cursor-pointer shrink-0 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )} {...props}>
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <Check className="size-4" />
      </span>
      {children}
    </div>
  );
});
DropdownMenuCheckboxItem.displayName = 'DropdownMenuCheckboxItem';

interface DropdownMenuRadioItemProps {
  className?: string;
  checked?: boolean;
}

const DropdownMenuRadioItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { checked?: boolean }
>(({ className, children, checked, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative flex cursor-pointer shrink-0 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )} {...props}>
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <div className="flex items-center justify-center">
          <div className="size-3 rounded-full border border-primary bg-[length:120%_120%] bg-[radial-gradient(closest-side,_currentColor_90%,_transparent_0)]" />
        </div>
      </span>
      {children}
    </div>
  );
});
DropdownMenuRadioItem.displayName = 'DropdownMenuRadioItem';

const DropdownMenuSub = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'
>>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative flex cursor-pointer shrink-0 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )} {...props}>
      <span>{children}</span>
      <ChevronRight className="ml-auto size-4 opacity-50" />
    </div>
  );
});
DropdownMenuSub.displayName = 'DropdownMenuSub';

const DropdownMenuSubContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'
>>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'relative z-50 min-w-[8rem] overflow-hidden rounded-md border border-jt-border bg-jt-surface p-1 shadow-lg',
        className
      )} {...props}>
      {children}
    </div>
  );
});
DropdownMenuSubContent.displayName = 'DropdownMenuSubContent';

interface DropdownMenuShortcutProps {
  className?: string;
}

const DropdownMenuShortcut = ({ className, ...props }: DropdownMenuShortcutProps) => (
  <span className={cn('ml-auto text-xs tracking-widest text-muted-foreground', className)} {...props} />
);
DropdownMenuShortcut.displayName = 'DropdownMenuShortcut';

interface CheckboxIndicatorProps {
  className?: string;
}

const CheckboxIndicator = ({ className, ...props }: CheckboxIndicatorProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn('size-4', className)}
    {...props}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
CheckboxIndicator.displayName = 'CheckboxIndicator';

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuShortcut,
};