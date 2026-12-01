import Link from 'next/link';
import { Camera, ChevronRight } from 'lucide-react';

/** Encadré « photos » : combien de plats ont une photo, et la couverture. */
export default function PhotoProgress({ withPhoto, total, hasCover }: { withPhoto: number; total: number; hasCover: boolean }) {
  if (total === 0 || (withPhoto === total && hasCover)) return null;
  const pct = Math.round((withPhoto / total) * 100);
  const missing = total - withPhoto;
  return (
    <section className="overflow-hidden rounded-lg border border-mangue-400 bg-mangue-50">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mangue-400 text-ink-900"><Camera className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="section-title">Vos clients choisissent avec les yeux</h2>
          <p className="mt-1 text-sm text-ink-600">
            Un plat avec une belle photo donne envie de commander. Une photo prise au téléphone suffit, s’il y a de la lumière.
          </p>
          <div className="mt-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Plats avec photo</span>
              <span className="num text-ink-600">{withPhoto} sur {total}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white ring-1 ring-mangue-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Plats avec photo">
              <div className="h-full rounded-full bg-mangue-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-mangue-200 bg-white/60 px-5 py-3">
        {missing > 0 && (
          <Link href="/dashboard/menu?photos=manquantes" className="btn-dark btn-sm">
            <Camera className="h-3.5 w-3.5" />Ajouter {missing} photo{missing > 1 ? 's' : ''}
          </Link>
        )}
        {!hasCover && (
          <Link href="/dashboard/parametres#images" className="btn-outline btn-sm">Ajouter une photo de couverture<ChevronRight className="h-3.5 w-3.5" /></Link>
        )}
      </div>
    </section>
  );
}
