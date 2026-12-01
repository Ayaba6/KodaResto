'use client';

import { useState } from 'react';
import { Camera, ChevronDown, Crop, Sparkles, Sun } from 'lucide-react';

const TIPS = [
  { icon: Sun, title: 'Lumière du jour', text: 'Photographiez près d’une fenêtre ou dehors, à l’ombre. Évitez le flash, qui rend les plats plats et brillants.' },
  { icon: Camera, title: 'Vu de dessus ou de trois quarts', text: 'Au-dessus pour les plats en sauce et les assiettes garnies, de trois quarts pour les burgers et les grillades.' },
  { icon: Sparkles, title: 'Assiette propre, fond simple', text: 'Essuyez les bords de l’assiette. Une table en bois ou un pagne uni met le plat en valeur.' },
  { icon: Crop, title: 'Le plat remplit la photo', text: 'Approchez-vous : le plat doit occuper presque toute l’image. Pour la couverture, tenez le téléphone à l’horizontale.' },
];

/** Conseils pour prendre de bonnes photos au téléphone. */
export default function PhotoTips({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-ink-100 bg-white">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={open}>
        <span className="flex items-center gap-2 text-sm font-medium"><Camera className="h-4 w-4 text-piment-600" />Réussir ses photos au téléphone</span>
        <ChevronDown className={`h-4 w-4 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="grid gap-4 border-t border-ink-100 px-4 py-4 sm:grid-cols-2">
          {TIPS.map((t) => (
            <li key={t.title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mangue-50 text-mangue-700"><t.icon className="h-4 w-4" /></span>
              <div><p className="text-sm font-medium">{t.title}</p><p className="mt-0.5 text-sm text-ink-500">{t.text}</p></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
