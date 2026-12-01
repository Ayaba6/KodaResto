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
  href?: string;       // lien du plat central (accueil)
};

type Props = {
  slides: DishSlide[];
  interval?: number;                              // durée d'affichage d'un plat (ms)
  label?: string;
  /** Largeur du plat central (classes Tailwind) : le reste de l'écran montre les plats voisins. */
  slideWidth?: string;
  /** 'stage' : écran sombre autonome (page restaurant). 'bare' : sans fond, posé sur la bannière (accueil). */
  variant?: 'stage' | 'bare';
  action?: (slide: DishSlide) => React.ReactNode; // bouton sur le plat central (ex. ajouter au panier)
};

/**
 * Carrousel 3D : les plats tournent en arc, celui du centre est en grand avec un zoom lent,
 * les voisins s'inclinent et s'assombrissent sur les côtés.
 * Tourne tout seul ; on peut attraper et faire glisser (souris ou doigt), cliquer un voisin,
 * utiliser les flèches ou le clavier. Pause au survol et bouton pause.
 * Pas de rotation automatique si l'utilisateur a demandé moins d'animations.
 */
export default function DishCarousel({
  slides, interval = 4000, label = 'Plats du jour',
  slideWidth = 'w-[64%] sm:w-[40%] lg:w-[30%]', variant = 'stage', action,
}: Props) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [dragX, setDragX] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const count = slides.length;
  const paused = hover || userPaused || holding || reduced || drag.current !== null;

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

  /** Après un geste, on laisse le temps de regarder avant de reprendre la rotation. */
  function holdAWhile() {
    setHolding(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setHolding(false), 7000);
  }

  if (count === 0) return null;

  /** Position d'un plat par rapport au centre : 0 = centre, -1 = à gauche, 1 = à droite… (en boucle) */
  const offset = (i: number) => {
    let d = i - index;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  // Glisser : pendant le geste, tout l'arc suit le doigt ; au relâché, on passe au plat suivant ou précédent
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
    holdAWhile();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 6) drag.current.moved = true;
    setDragX(dx);
  };
  const endDrag = () => {
    if (!drag.current) return;
    const dx = dragX;
    const moved = drag.current.moved;
    drag.current = moved ? { x: 0, moved: true } : null; // garde « moved » le temps d'annuler le clic
    setDragX(0);
    if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); }
    setTimeout(() => { drag.current = null; }, 0);
  };

  const stage = variant === 'stage';
  const dragShift = dragX / 3.2; // en %, appliqué à tous les plats pendant le glissé

  return (
    <div
      className={`group/car relative touch-pan-y select-none ${stage ? 'pagne overflow-hidden rounded-2xl bg-ink-950 px-2 pb-2 pt-8 sm:pt-10' : 'pt-2'}`}
      role="region"
      aria-roledescription="carrousel"
      aria-label={label}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); endDrag(); }}
      onFocus={() => setHover(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      }}
    >
      {/* Halo chaud derrière le plat central */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-3/4 w-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mangue-500/15 blur-3xl" aria-hidden />

      <div
        className={`relative cursor-grab active:cursor-grabbing ${stage ? '' : 'overflow-x-clip'}`}
        style={{ perspective: '1200px' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
      >
        {/* Cale invisible : donne sa hauteur à l'écran d'après la taille du plat central */}
        <div className={`invisible mx-auto aspect-[4/5] ${slideWidth}`} aria-hidden />

        <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
          {slides.map((s, i) => {
            const d = offset(i);
            const abs = Math.abs(d);
            const active = d === 0;
            const visible = abs <= 2;
            const x = Math.sign(d) * (abs === 0 ? 0 : 74 + (abs - 1) * 52); // décalage horizontal en % de la largeur
            const transform = `translateX(calc(-50% + ${x + dragShift}%)) translateZ(${-abs * 140}px) rotateY(${Math.max(-40, Math.min(40, -d * 34))}deg) scale(${active ? 1 : 0.9})`;
            const animated = drag.current === null;

            const card = (
              <div className={`relative h-full w-full overflow-hidden rounded-xl bg-ink-800 ring-1 ring-white/10 ${active ? 'shadow-2xl shadow-black/60' : 'shadow-xl shadow-black/40'}`}>
                <img
                  src={s.image}
                  alt=""
                  draggable={false}
                  loading={abs <= 1 ? 'eager' : 'lazy'}
                  className={`pointer-events-none absolute inset-0 h-full w-full object-cover ease-linear ${active && !reduced ? 'scale-[1.14]' : 'scale-100'}`}
                  style={{ transitionProperty: 'transform', transitionDuration: active && !paused ? `${interval + 800}ms` : '700ms' }}
                />
                <div className={`absolute inset-0 transition-colors duration-700 ${active ? 'bg-gradient-to-t from-ink-950/90 via-ink-950/5 to-transparent' : 'bg-ink-950/55'}`} aria-hidden />
                <div className={`absolute inset-x-0 bottom-0 p-4 transition-all duration-500 sm:p-5 ${active ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
                  <p className="line-clamp-2 font-display text-xl font-bold leading-tight text-white sm:text-[1.4rem]">{s.name}</p>
                  {s.subtitle && <p className="mt-0.5 truncate text-sm text-white/75">{s.subtitle}</p>}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="inline-flex items-baseline gap-2">
                      <span className="num whitespace-nowrap rounded-md bg-mangue-400 px-2 py-0.5 text-sm font-semibold text-ink-900">{fcfa(s.price)}</span>
                      {s.oldPrice != null && s.oldPrice !== s.price && <span className="num text-xs text-white/60 line-through">{fcfa(s.oldPrice)}</span>}
                    </p>
                    {action && active && <div onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>{action(s)}</div>}
                  </div>
                </div>
              </div>
            );

            return (
              <div
                key={s.id}
                role="group"
                aria-roledescription="diapositive"
                aria-label={`${i + 1} sur ${count} : ${s.name}`}
                aria-hidden={!active}
                className={`absolute left-1/2 top-0 aspect-[4/5] ${slideWidth} ${animated ? 'transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,0.8,0.25,1)]' : ''}`}
                style={{ transform, opacity: visible ? (active ? 1 : abs === 1 ? 0.92 : 0.5) : 0, zIndex: 20 - abs, pointerEvents: visible ? 'auto' : 'none' }}
              >
                {active ? (
                  s.href ? <Link href={s.href} className="block h-full" draggable={false}>{card}</Link> : card
                ) : (
                  <button type="button" tabIndex={-1} onClick={() => go(i)} className="block h-full w-full text-left" aria-label={`Voir ${s.name}`}>{card}</button>
                )}
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Plat précédent"
              className="absolute left-1 top-1/2 z-40 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow-lg transition-opacity focus-visible:opacity-100 sm:flex sm:opacity-0 sm:group-hover/car:opacity-100">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={next} aria-label="Plat suivant"
              className="absolute right-1 top-1/2 z-40 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow-lg transition-opacity focus-visible:opacity-100 sm:flex sm:opacity-0 sm:group-hover/car:opacity-100">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="relative z-40 mt-5 flex items-center justify-center gap-3 pb-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Choisir un plat">
            {slides.map((s, i) => (
              <button key={s.id} type="button" role="tab" aria-selected={i === index} aria-label={`Voir ${s.name}`} onClick={() => { go(i); holdAWhile(); }}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-500 ${i === index ? 'w-8 bg-white/20' : 'w-1.5 bg-white/35 hover:bg-white/60'}`}>
                {i === index && (
                  <span key={`${index}-${paused}`} className="absolute inset-y-0 left-0 rounded-full bg-mangue-400"
                    style={paused ? { width: '100%' } : { animation: `carousel-progress ${interval}ms linear forwards` }} />
                )}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setUserPaused(!userPaused)} className="flex h-7 w-7 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            aria-label={userPaused ? 'Reprendre la rotation' : 'Mettre la rotation en pause'}>
            {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
