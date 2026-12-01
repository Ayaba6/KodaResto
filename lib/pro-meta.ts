import type { Metadata } from 'next';

/**
 * Métadonnées de l'appli « KodaResto Pro » (gérants, équipes, super admin, livreurs).
 * Ces pages pointent vers leur propre manifeste : installées depuis ici, elles
 * donnent une appli séparée de l'appli client « KodaResto ».
 */
export const proMetadata: Metadata = {
  title: 'KodaResto Pro',
  applicationName: 'KodaResto Pro',
  manifest: '/manifest-pro.webmanifest',
  appleWebApp: { capable: true, title: 'KodaResto Pro', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico', sizes: 'any' }],
    apple: [{ url: '/icons/pro-apple-180.png', sizes: '180x180' }],
  },
  robots: { index: false, follow: false },
};

/** Pages de l'appli Pro (pour adapter le bandeau d'installation). */
export const PRO_PREFIXES = ['/pro', '/connexion', '/dashboard', '/admin', '/livreur'];
export const isProPath = (path: string) => PRO_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
