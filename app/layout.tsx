import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, IBM_Plex_Sans } from 'next/font/google';
import PwaRegister from '@/components/PwaRegister';
import InstallPrompt from '@/components/InstallPrompt';
import './globals.css';

const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap' });
const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  applicationName: 'KodaResto',
  manifest: '/manifest-client.webmanifest', // appli client ; les pages pro utilisent /manifest-pro.webmanifest
  appleWebApp: { capable: true, title: 'KodaResto', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  title: 'KodaResto — Les menus du jour près de chez vous',
  description: 'Consultez les menus du jour des restaurants, commandez en livraison ou à emporter et payez à la réception.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0F2E22' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${plex.variable} ${display.variable}`}>
      <head>
        {/* Garde l'invitation d'installation si le navigateur l'envoie avant le chargement de React */}
        <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__kodaInstall=e;});" }} />
      </head>
      <body>
        {children}
        <PwaRegister />
        <InstallPrompt />
      </body>
    </html>
  );
}
