import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Condensed } from 'next/font/google';
import './globals.css';

const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap' });
const plexCond = IBM_Plex_Sans_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-plex-cond', display: 'swap' });

export const metadata: Metadata = {
  title: 'KodaResto — Les menus du jour près de chez vous',
  description: 'Consultez les menus du jour des restaurants, commandez en livraison ou à emporter et payez à la réception.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#14213D' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${plex.variable} ${plexCond.variable}`}>
      <body>{children}</body>
    </html>
  );
}
