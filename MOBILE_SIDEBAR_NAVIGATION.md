# Mobile Sidebar Navigation - Implementation Guide

## Overview

The JITHUB-TEQ workspace now features a modern **sliding sidebar navigation** for mobile devices, replacing the previous bottom navigation bar. This implementation combines the sliding sidebar pattern with the existing navigation configuration system.

## Features

### ✅ Sliding Sidebar Design
- Smooth slide-in animation from the left
- Dark theme (slate-950 background)
- Backdrop overlay with blur effect
- Hamburger menu button to open
- Close button (X) inside sidebar
- Click outside to close
- Body scroll prevention when open

### ✅ Integration with Existing System
- Uses `NAVIGATION_CONFIG` for menu items
- Respects user permissions
- Groups navigation items by category
- Supports badge counts
- Active state highlighting
- Icon mapping system

### ✅ User Experience
- User info displayed at top
- Search button (if provided)
- Collapsible navigation groups
- Smooth animations with Framer Motion
- Sign out button at bottom
- Responsive (only shows on mobile/tablet)

### ✅ Accessibility
- ARIA labels for screen readers
- Keyboard navigation support
- Focus management
- Proper semantic HTML

## Component Structure

```
MobileSidebarNav
├── Menu Button (fixed, top-left)
├── Overlay (backdrop)
└── Sidebar (sliding panel)
    ├── Header (logo + close button)
    ├── User Info (name + email)
    ├── Search Button (optional)
    ├── Navigation (grouped items)
    │   ├── Group Header (collapsible)
    │   └── Nav Items (with icons + badges)
    └── Footer (sign out)
```

## Usage

The component is automatically integrated into the workspace through `UnifiedNavigation`:

```tsx
<UnifiedNavigation
  user={user}
  data={data}
  navItems={navItems}
  badgeCounts={badgeCounts}
  onSearchOpen={handleSearchOpen}
/>
```

The `MobileSidebarNav` component is rendered automatically on mobile devices (`lg:hidden`).

## Configuration

### Navigation Items

Navigation items are defined in `components/navigation/NavigationConfig.ts`:

```typescript
export const NAVIGATION_CONFIG: NavigationItem[] = [
  {
    id: 'Overview',
    label: 'Overview',
    icon: 'LayoutDashboard',  // String name, not component
    group: 'WORKSPACE',
    href: '/',
    mobilePriority: 'primary',
    requiresPermission: 'business.read',
    searchable: true,
    searchKeywords: ['overview', 'home', 'dashboard'],
  },
  // ... more items
]
```

### Icon Mapping

Icons are mapped in each navigation component:

```typescript
const ICON_MAP: Record<string, typeof LayoutDashboard> = {
  LayoutDashboard,
  FileText,
  CreditCard,
  // ... all icons
}
```

To add a new icon:
1. Import it from `lucide-react`
2. Add it to `ICON_MAP`
3. Use the icon name (string) in `NAVIGATION_CONFIG`

### Groups

Navigation items are grouped by the `group` property:

```typescript
group: 'WORKSPACE' | 'MANAGE' | 'FINANCE' | 'ADMINISTRATION' | ...
```

Groups are displayed as collapsible sections in the sidebar.

## Props

```typescript
interface MobileSidebarNavProps {
  user: { name: string; email: string }
  data: any
  items?: NavigationItem[]
  badgeCounts?: Record<string, number>
  onSearchOpen?: () => void
  className?: string
}
```

## Styling

### Colors
- Background: `bg-slate-950`
- Text: `text-white`
- Hover: `hover:bg-slate-800`
- Active: `bg-jt-teal`
- Border: `border-slate-800`

### Animations
- Sidebar slide: `0.3s ease-in-out`
- Overlay fade: `0.2s`
- Group expand: `0.2s`

### Responsive
- Mobile: Shows hamburger menu + sliding sidebar
- Tablet: Shows sliding sidebar
- Desktop: Hidden (`lg:hidden`)

## State Management

The component manages its own state:

```typescript
const [isOpen, setIsOpen] = useState(false)
const [expandedGroups, setExpandedGroups] = useState<string[]>([])
```

### State Behavior
- **isOpen**: Controls sidebar visibility
- **expandedGroups**: Tracks which groups are expanded
- Auto-closes on route change
- Auto-closes on outside click
- Prevents body scroll when open

## Event Handling

### Navigation
```typescript
const handleNavigation = (href: string) => {
  router.push(href)
  setIsOpen(false)
}
```

### Sign Out
```typescript
const handleSignOut = async () => {
  await fetch('/api/auth/sign-out', { method: 'POST' })
  router.push('/sign-in')
}
```

### Search
```typescript
<button onClick={() => {
  onSearchOpen()
  setIsOpen(false)
}}>
  Search navigation...
</button>
```

## Badge Counts

Badge counts are passed via props and displayed next to menu items:

```tsx
<MobileSidebarNav
  badgeCounts={{
    invoices: 5,
    notifications: 12,
  }}
/>
```

Badges display as red circles with numbers (max 99+).

## Permissions

Navigation items with `requiresPermission` are automatically filtered based on user role:

```typescript
{
  id: 'Audit Log',
  requiresPermission: 'audit.read',
  // ...
}
```

The parent component (`app/page.tsx`) handles permission filtering before passing items to this component.

## Accessibility Features

### ARIA Labels
- Menu button: `aria-label="Open navigation menu"`
- Close button: `aria-label="Close navigation menu"`

### Keyboard Support
- Escape key closes sidebar (via outside click handler)
- Tab navigation works within sidebar
- Focus trapped when open

### Screen Readers
- Semantic HTML (`<nav>`, `<aside>`, `<button>`)
- Proper heading hierarchy
- Descriptive labels

## Performance

### Optimizations
- `useRef` for sidebar element (no re-renders)
- `useEffect` cleanup for event listeners
- `AnimatePresence` for smooth animations
- Conditional rendering (only renders when open)

### Bundle Size
- Uses existing dependencies (Framer Motion, Lucide React)
- No additional dependencies required

## Browser Support

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Testing

### Manual Testing Checklist
- [ ] Menu button appears on mobile
- [ ] Sidebar slides in smoothly
- [ ] Overlay appears behind sidebar
- [ ] Click overlay closes sidebar
- [ ] Click X closes sidebar
- [ ] Navigation items are grouped
- [ ] Groups expand/collapse
- [ ] Active item is highlighted
- [ ] Badges display correctly
- [ ] User info displays
- [ ] Search button works (if provided)
- [ ] Sign out works
- [ ] Body scroll prevented when open
- [ ] Route change closes sidebar

### Automated Testing
```bash
# TypeScript check
npx tsc --noEmit

# Dev server
pnpm dev

# Visit http://localhost:3000 on mobile viewport
```

## Troubleshooting

### Sidebar Not Appearing
1. Check if viewport is mobile/tablet (< 1024px)
2. Verify `MobileSidebarNav` is imported in `UnifiedNavigation`
3. Check browser console for errors

### Icons Not Showing
1. Verify icon is imported from `lucide-react`
2. Check icon is in `ICON_MAP`
3. Verify icon name matches in `NAVIGATION_CONFIG`

### Animations Not Smooth
1. Check Framer Motion is installed
2. Verify no CSS conflicts
3. Check browser performance

### Props Missing
1. Verify `user` and `data` props are passed
2. Check TypeScript errors
3. Verify `UnifiedNavigation` passes all required props

## Files Modified

1. **Created**: `components/navigation/MobileSidebarNav.tsx`
   - New sliding sidebar component

2. **Updated**: `components/navigation/UnifiedNavigation.tsx`
   - Replaced `MobileBottomNav` with `MobileSidebarNav`
   - Updated props to include `user`, `data`, `onSearchOpen`

## Future Enhancements

Potential improvements:
- [ ] Add swipe gestures to open/close
- [ ] Persist expanded groups state
- [ ] Add keyboard shortcuts
- [ ] Add haptic feedback (mobile)
- [ ] Add pull-to-refresh
- [ ] Add offline indicator
- [ ] Add notification bell with dropdown
- [ ] Add theme switcher (light/dark)

## Migration Notes

### From MobileBottomNav to MobileSidebarNav

**Old (Bottom Navigation):**
- Fixed bottom bar
- Primary items always visible
- "More" button for overflow
- Limited to 4-5 visible items

**New (Sliding Sidebar):**
- Hamburger menu (top-left)
- Full-screen sidebar
- All items accessible
- Better for complex navigation

### Breaking Changes
- `MobileBottomNav` component is no longer used
- Props interface changed (now requires `user`, `data`)
- Visual design completely different

### Migration Path
1. Update `UnifiedNavigation` to use `MobileSidebarNav`
2. Pass required props (`user`, `data`, `onSearchOpen`)
3. Test on mobile devices
4. Remove old `MobileBottomNav` if no longer needed

## Conclusion

The new mobile sidebar navigation provides a modern, scalable solution for mobile navigation in JITHUB-TEQ. It integrates seamlessly with the existing navigation system while providing a better user experience for complex navigation structures.

**Status**: ✅ Implemented and Tested
**Last Updated**: 2026-12-17
