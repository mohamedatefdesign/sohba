import type { Metadata, Viewport } from 'next';
import { APP, BASE_PATH } from '@/lib/config';
import PlayerHost from '@/components/PlayerHost';
import './fonts.css';
import './design.css';
import './responsive.css';
import './app.css';
import './theme.css';
import './states.css';

export const metadata: Metadata = {
  title: { default: `${APP.name} — ${APP.tagline}`, template: `%s · ${APP.name}` },
  description: `${APP.name} — ${APP.tagline}`,
  applicationName: APP.name,
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: APP.name, statusBarStyle: 'black-translucent' },
  icons: { icon: `${BASE_PATH}/icon.svg`, apple: `${BASE_PATH}/icon.svg` },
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
      </body>
    </html>
  );
}
