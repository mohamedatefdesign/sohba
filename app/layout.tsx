import type { Metadata, Viewport } from 'next';
import { APP, BASE_PATH } from '@/lib/config';
import PlayerHost from '@/components/PlayerHost';
import ServiceWorker from '@/components/ServiceWorker';
import './fonts.css';
import './design.css';
import './responsive.css';
import './app.css';
import './theme.css';
import './states.css';
import './shell.css';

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
  themeColor: '#0b0e08',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <PlayerHost>{children}</PlayerHost>
        <ServiceWorker />
      </body>
    </html>
  );
}
