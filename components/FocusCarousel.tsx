'use client';

import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Props = {
  children: React.ReactNode;
  label: string;
  /** Carte à centrer au départ (par défaut la 2e s'il y en a au moins 3, pour montrer des voisins des deux côtés) */
  startIndex?: number;
};

/**
 * Bande horizontale de cartes : la carte au centre est la plus grande, les autres rapetissent
 * et se chevauchent en s'éloignant. Pas de défilement automatique : on balaie au doigt,
 * on fait glisser à la souris, on utilise les flèches ou le clavier. Arrêt toujours centré sur une carte.
 */
export default function FocusCarousel({ children, label, startIndex }: Props) {
  const items = Children.toArray(children);
  const n = items.length;
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const frame = useRef<number | null>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [current, setCurrent] = useState(0);

  /** Taille, transparence et ordre d'empilement de chaque carte selon sa distance au centre */
  const paint = useCallback(() => {
    frame.current = null;
    const el = track.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.current.forEach((c, i) => {
      if (!c) return;
      const r = c.getBoundingClientRect();
      const dist = Math.abs(r.left + r.width / 2 - mid) / r.width; // en nombre de cartes
      if (dist < bestDist) { bestDist = dist; best = i; }
      const k = Math.min(dist, 3);
      const inner = c.firstElementChild as HTMLElement | null;
      if (inner) {
        inner.style.transform = `scale(${1 - k * 0.1})`;
        inner.style.opacity = String(1 - k * 0.18);
      }
      c.style.zIndex = String(100 - Math.round(k * 10));
    });
    setCurrent(best);
  }, []);

  const schedule = useCallback(() => {
    if (frame.current === null) frame.current = requestAnimationFrame(paint);
  }, [paint]);

  const centerOn = useCallback((i: number, smooth = true) => {
    const el = track.current;
    const c = cards.current[Math.max(0, Math.min(n - 1, i))];
    if (!el || !c) return;
    const left = c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2;
    el.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  }, [n]);

  // Position de départ + mise à jour au redimensionnement
  useEffect(() => {
    const start = startIndex ?? (n >= 3 ? 1 : 0);
    centerOn(start, false);
    paint();
    const onResize = () => { centerOn(current, false); schedule(); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); if (frame.current) cancelAnimationFrame(frame.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  // Glisser à la souris (au doigt, le défilement natif du téléphone suffit)
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
    track.current.style.scrollSnapType = 'none';
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !track.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 5) drag.current.moved = true;
    track.current.scrollLeft = drag.current.left - dx;
  };
  const endDrag = () => {
    if (!drag.current || !track.current) return;
    const moved = drag.current.moved;
    track.current.style.scrollSnapType = '';
    centerOn(current);
    drag.current = moved ? { x: 0, left: 0, moved: true } : null;
    setTimeout(() => { drag.current = null; }, 0); // le clic qui suit un glissé est ignoré
  };

  if (n === 0) return null;

  return (
    <div className="group/fc relative" role="region" aria-roledescription="carrousel" aria-label={label}>
      <div
        ref={track}
        tabIndex={0}
        onScroll={schedule}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); centerOn(current + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); centerOn(current - 1); }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
        className="no-scrollbar flex snap-x snap-mandatory items-center overflow-x-auto overscroll-x-contain py-4 outline-none [--card:13.5rem] sm:cursor-grab sm:[--card:15rem] sm:active:cursor-grabbing"
        style={{ paddingInline: 'calc(50% - var(--card) / 2)' }}
      >
        {items.map((child, i) => (
          <div
            key={i}
            ref={(el) => { cards.current[i] = el; }}
            className="relative w-[var(--card)] shrink-0 snap-center [&:not(:first-child)]:-ml-5"
            role="group"
            aria-roledescription="diapositive"
            aria-label={`${i + 1} sur ${n}`}
            onFocusCapture={() => { if (i !== current) centerOn(i); }}
          >
            <div className="origin-center transition-[transform,opacity] duration-150 ease-out will-change-transform">{child}</div>
          </div>
        ))}
      </div>

      {n > 1 && (
        <>
          <button type="button" onClick={() => centerOn(current - 1)} disabled={current === 0} aria-label="Plat précédent"
            className="absolute left-0 top-1/2 z-[120] hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink-900 shadow-lg ring-1 ring-ink-100 transition-opacity disabled:!opacity-0 sm:flex sm:opacity-0 sm:group-hover/fc:opacity-100 sm:focus-visible:opacity-100">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => centerOn(current + 1)} disabled={current === n - 1} aria-label="Plat suivant"
            className="absolute right-0 top-1/2 z-[120] hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink-900 shadow-lg ring-1 ring-ink-100 transition-opacity disabled:!opacity-0 sm:flex sm:opacity-0 sm:group-hover/fc:opacity-100 sm:focus-visible:opacity-100">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="flex items-center justify-center gap-1.5" aria-hidden>
            {items.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'w-6 bg-piment-600' : 'w-1.5 bg-ink-200'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
