import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'JITHUB TEQ | Intelligent Business Management',
  description:
    'Enterprise multi-tenant ERP workspace for finance, sales, procurement, inventory, service desk, and business intelligence.',
  generator: 'JITHUB-TEQ',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0F4C3A' },
    { media: '(prefers-color-scheme: dark)', color: '#081C15' },
  ],
};

const themeScript = `
(function(){
  try {
    var m = localStorage.getItem('jithub-theme') || 'system';
    var d = m === 'dark' || (m === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (d) { document.documentElement.classList.add('dark'); document.documentElement.style.colorScheme = 'dark'; }
    else { document.documentElement.classList.remove('dark'); document.documentElement.style.colorScheme = 'light'; }
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
