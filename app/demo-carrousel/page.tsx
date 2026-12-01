'use client';

import DishCarousel, { type DishSlide } from '@/components/DishCarousel';
import FocusCarousel from '@/components/FocusCarousel';

// Page de démonstration du carrousel, visible uniquement en développement (npm run dev).
const COLORS = [['#C2361E', '#F5B400'], ['#0F2E22', '#1E8A4C'], ['#9E2B17', '#EC7F66'], ['#A87700', '#FFD45C'], ['#173B2D', '#97AA9F'], ['#561810', '#D8432A']];
const NAMES = ['Riz gras au poulet', 'Tô sauce gombo', 'Poulet bicyclette braisé', 'Attiéké poisson', 'Ragoût d’igname', 'Brochettes de mouton'];

const img = (a: string, b: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><radialGradient id="g" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="200" cy="230" r="120" fill="#fff" opacity=".9"/><circle cx="200" cy="230" r="85" fill="${a}" opacity=".85"/></svg>`)}`;

const slides: DishSlide[] = NAMES.map((name, i) => ({
  id: String(i), name, image: img(COLORS[i][0], COLORS[i][1]), price: 1500 + i * 500, oldPrice: i === 1 ? 2500 : null, subtitle: 'Restaurant de démonstration',
}));

export default function Demo() {
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <main className="pagne min-h-screen bg-ink-900 py-12">
      <h1 className="mb-6 text-center font-display text-3xl font-bold text-white">Démo carrousel</h1>
      <div className="mx-auto max-w-6xl"><DishCarousel slides={slides} variant="bare" slideWidth="w-[66%] sm:w-[38%] lg:w-[27%]" /></div>
      <div className="mx-auto mt-12 max-w-3xl rounded-2xl bg-canvas py-6">
        <h2 className="mb-1 px-4 text-xl font-bold">Plats (bande par catégorie)</h2>
        <FocusCarousel label="Démo catégorie">
          {slides.map((s) => (
            <article key={s.id} className="overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-ink-100">
              <div className="relative aspect-[4/5]">
                <img src={s.image} alt="" draggable={false} className="pointer-events-none h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-display text-lg font-bold">{s.name}</p>
                  <div className="mt-3 flex items-center justify-between"><span className="num rounded-md bg-mangue-400 px-2 py-0.5 text-sm font-semibold text-ink-900">{s.price} FCFA</span><button className="btn-primary btn-sm h-9">Ajouter</button></div>
                </div>
              </div>
            </article>
          ))}
        </FocusCarousel>
      </div>
      <div className="mx-auto mt-12 max-w-3xl px-4"><DishCarousel slides={slides} slideWidth="w-[64%] sm:w-[42%]" action={() => <button className="btn-primary btn-sm h-9">Ajouter</button>} /></div>
    </main>
  );
}
