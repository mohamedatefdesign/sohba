import type { Metadata, Viewport } from 'next';
import { preload } from 'react-dom';
import plexRegular from './fonts/plex-400-arabic.woff2';
import plexSemibold from './fonts/plex-600-arabic.woff2';
import { APP, BASE_PATH } from '@/lib/config';
import PlayerHost from '@/components/PlayerHost';
import ServiceWorker from '@/components/ServiceWorker';
import { BOOT_SCRIPT } from '@/lib/themeBoot';
import { photoCss } from '@/lib/photos';
import './fonts.css';
import './design.css';
import './responsive.css';
import './app.css';
import './theme.css';
import './states.css';
import './calc.css';
import './shell.css';
import './mine.css';
import './content.css';
import './share.css';
import './pagecolour.css';
import './dhikr.css';
import './mushaftools.css';
import './worship.css';

export const metadata: Metadata = {
  title: { default: `${APP.name} — ${APP.tagline}`, template: `%s · ${APP.name}` },
  description: `${APP.name} — ${APP.tagline}`,
  applicationName: APP.name,
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: APP.name, statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: `${BASE_PATH}/icon.svg`, type: 'image/svg+xml' },
      { url: `${BASE_PATH}/icons/icon-192.png`, type: 'image/png', sizes: '192x192' },
    ],
    apple: { url: `${BASE_PATH}/icons/apple-touch-icon.png`, sizes: '180x180' },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// the two arabic files the first screen needs: fetched with the stylesheet, so
// the first lines are not laid out twice. the import gives the same hashed file
// the stylesheet asks for
const FIRST_FONTS = [plexRegular, plexSemibold].map((f) => (typeof f === 'string' ? f : (f as { src: string }).src));

export default function RootLayout({ children }: { children: React.ReactNode }) {
  for (const href of FIRST_FONTS) preload(href, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <html lang="ar" dir="rtl">
      {/* the photo themes' rules are in place before the boot script names one */}
      <head>
        <style dangerouslySetInnerHTML={{ __html: photoCss() }} />
      </head>
      {/* the boot script writes the skin on <body> before React sees it */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <PlayerHost>{children}</PlayerHost>
        <ServiceWorker />
      </body>
    </html>
  );
}
