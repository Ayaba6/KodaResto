'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { fcfa } from '@/lib/utils';

export type DishSlide = {
  id: string;
  name: string;
  image: string;
  price: number;
  oldPrice?: number | null;
  subtitle?: string;   // nom du restaurant, description…
  href?: string;       // lien de la diapositive (accueil)
};

type Props = {
  slides: DishSlide[];
  interval?: number;                          // durée d'affichage d'une photo (ms)
  label?: string;
  className?: string;                         // hauteur / ratio du carrousel
  action?: (slide: DishSlide) => React.ReactNode; // bouton sur la photo (ex. ajouter au panier)
};

/**
 * Carrousel de plats qui tourne tout seul.
 * - Pause au survol, au clavier, au toucher, et bouton pause (accessibilité).
 * - Balayage du doigt sur mobile, flèches du clavier.
 * - Pas de défilement automatique si l'utilisateur a demandé moins d'animations.
 */
export default function DishCarousel({ slides, interval = 4500, label = 'Plats du jour', className = 'aspect-[4/3]', action }: Props) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [touchPause, setTouchPause] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const count = slides.length;
  const paused = hover || userPaused || touchPause || reduced;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  useEffect(() => {
    if (paused || count < 2) return;
    const t = setTimeout(next, interval);
    return () => clearTimeout(t);
  }, [paused, count, interval, next, index]);

  useEffect(() => () => { if (resumeTimer.current) clearTimeout(resumeTimer.current); }, []);

  // Après un geste sur mobile, on laisse le temps de regarder avant de reprendre
  function holdAfterTouch() {
    setTouchPause(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setTouchPause(false), 8000);
  }

  if (count === 0) return null;

  return (
    <div
      className={`group/car relative overflow-hidden rounded-xl bg-ink-950 ${className}`}
      role="region"
      aria-roledescription="carrousel"
      aria-label={label}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; holdAfterTouch(); }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) { if (dx < 0) next(); else prev(); }
        touchX.current = null;
      }}
    >
      {slides.map((s, i) => {
        const active = i === index;
        const body = (
          <>
            <img
              src={s.image}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`absolute inset-0 h-full w-full object-cover transition-transform ease-linear ${active && !reduced ? 'scale-[1.06]' : 'scale-100'}`}
              style={{ transitionDuration: active && !paused ? `${interval + 1200}ms` : '600ms' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/25 to-transparent" aria-hidden />
          </>
        );
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="diapositive"
            aria-label={`${i + 1} sur ${count} : ${s.name}`}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-700 ${active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
          >
            {s.href ? <Link href={s.href} tabIndex={active ? 0 : -1} className="absolute inset-0">{body}</Link> : body}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 pb-7 sm:p-5 sm:pb-8">
              <div className="min-w-0 text-white">
                <p className="truncate font-display text-xl font-bold leading-tight sm:text-2xl">{s.name}</p>
                {s.subtitle && <p className="mt-0.5 truncate text-sm text-white/75">{s.subtitle}</p>}
                <p className="mt-2 inline-flex items-baseline gap-2">
                  <span className="num rounded-md bg-mangue-400 px-2 py-0.5 font-semibold text-ink-900">{fcfa(s.price)}</span>
                  {s.oldPrice != null && s.oldPrice !== s.price && <span className="num text-sm text-white/60 line-through">{fcfa(s.oldPrice)}</span>}
                </p>
              </div>
              {action && active && <div className="pointer-events-auto shrink-0">{action(s)}</div>}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <button type="button" onClick={prev} aria-label="Plat précédent"
            className="absolute left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow transition-opacity focus-visible:opacity-100 group-hover/car:opacity-100">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={next} aria-label="Plat suivant"
            className="absolute right-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow transition-opacity focus-visible:opacity-100 group-hover/car:opacity-100">
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-4 pb-2.5 sm:px-5">
            <div className="flex flex-1 gap-1" role="tablist" aria-label="Choisir un plat">
              {slides.map((s, i) => (
                <button key={s.id} type="button" role="tab" aria-selected={i === index} aria-label={`Voir ${s.name}`} onClick={() => go(i)}
                  className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                  {i < index && <span className="absolute inset-0 bg-white" />}
                  {i === index && (
                    <span key={`${index}-${paused}`} className="absolute inset-y-0 left-0 bg-mangue-400"
                      style={paused ? { width: '100%' } : { animation: `carousel-progress ${interval}ms linear forwards` }} />
                  )}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setUserPaused(!userPaused)} className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 hover:text-white"
              aria-label={userPaused ? 'Reprendre le défilement' : 'Mettre le défilement en pause'}>
              {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
