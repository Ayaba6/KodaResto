import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KodaResto',
    short_name: 'KodaResto',
    description: 'Les menus du jour des restaurants près de chez vous. Commande, livraison et gestion de restaurant.',
    id: '/',
    start_url: '/?source=pwa', // l'appli ouvre l'écran retenu (tableau de bord, admin, livreur)
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'fr',
    background_color: '#F6F7F4',
    theme_color: '#0F2E22',
    categories: ['food', 'shopping', 'business'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Commandes', url: '/dashboard/commandes', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Menu du jour', url: '/dashboard/menu-du-jour', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
