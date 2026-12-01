'use client';

import { useEffect, useState } from 'react';
import * as QRCode from 'qrcode';
import { Check, Copy, Download, MessageCircle, Printer, Share2 } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { useRestaurant } from '@/components/RestaurantContext';
import { PageHeader } from '@/components/ui';
import { siteUrl } from '@/lib/utils';

const INK = '#0F2E22';

type Target = 'page' | 'commande';
const TARGETS: { id: Target; label: string; hint: string }[] = [
  { id: 'page', label: 'Ma page', hint: 'Le client voit vos photos, le menu du jour et commande.' },
  { id: 'commande', label: 'Commande directe', hint: 'Le client arrive directement sur la commande en 4 étapes.' },
];

export default function Partager() {
  const { restaurant } = useRestaurant();
  const [target, setTarget] = useState<Target>('page');
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => { setOrigin(siteUrl()); }, []);
  const url = origin
    ? (target === 'page' ? `${origin}/r/${restaurant.slug}` : `${origin}/commander?r=${restaurant.slug}`)
    : '';
  const shortUrl = url.replace(/^https?:\/\//, '');

  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: INK, light: '#FFFFFF' } })
      .then(setSvg)
      .catch(() => setSvg(''));
  }, [url]);

  async function downloadPng() {
    const data = await QRCode.toDataURL(url, { width: 1200, margin: 2, errorCorrectionLevel: 'M', color: { dark: INK, light: '#FFFFFF' } });
    const a = document.createElement('a');
    a.href = data;
    a.download = `qr-${restaurant.slug}.png`;
    a.click();
  }

  function copy() {
    navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  const message = `Commandez chez *${restaurant.name}* : menu du jour, livraison ou à emporter.\n${url}`;
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: restaurant.name, text: `Commandez chez ${restaurant.name}`, url }); } catch { /* annulé */ }
    } else copy();
  }

  return (
    <>
      <div className="print:hidden">
        <PageHeader title="QR code & affiche"
          description="Collez l’affiche au comptoir, sur les tables ou à l’entrée. Vos clients scannent avec l’appareil photo et commandent." />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* ───────── Affiche (c'est elle qui s'imprime) ───────── */}
        <div className="print-area mx-auto w-full max-w-[420px]">
          <div className="poster overflow-hidden rounded-xl border border-ink-200 bg-white shadow-sm">
            <div className="pagne-band h-2" aria-hidden />
            <div className="flex flex-col items-center px-8 pb-8 pt-9 text-center">
              <p className="text-sm font-medium text-piment-700">Menu du jour, livraison et à emporter</p>
              <h2 className="poster-title mt-2 font-display text-[34px] font-extrabold leading-[1.02] tracking-tight text-ink-900">{restaurant.name}</h2>
              <div className="poster-qr mt-7 aspect-square w-full max-w-[260px] rounded-lg border-2 border-ink-900 p-4 [&>svg]:h-full [&>svg]:w-full"
                aria-label={`QR code vers ${shortUrl}`} role="img"
                dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="poster-cta mt-6 font-display text-xl font-bold text-ink-900">Scannez pour commander</p>
              <p className="mt-1 text-sm text-ink-500">Ouvrez l’appareil photo de votre téléphone et visez le code.</p>
              <p className="num mt-4 break-all rounded-md bg-ink-50 px-3 py-1.5 text-[13px] text-ink-700">{shortUrl}</p>
            </div>
            <div className="flex items-center justify-center gap-2 border-t border-ink-100 bg-canvas px-6 py-3 text-xs text-ink-500">
              <LogoMark className="h-5 w-5 rounded" />
              <span>Commandes en ligne avec <b className="font-semibold text-ink-700">KodaResto</b>, par Kodalink</span>
            </div>
          </div>
        </div>

        {/* ───────── Réglages et actions ───────── */}
        <div className="space-y-6 print:hidden">
          <section>
            <h2 className="font-semibold">Où mène le QR code ?</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Destination du QR code">
              {TARGETS.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={target === t.id} onClick={() => setTarget(t.id)}
                  className={`rounded-lg border p-4 text-left transition-colors ${target === t.id ? 'border-piment-600 bg-piment-50 ring-1 ring-piment-600' : 'border-ink-200 bg-white hover:border-ink-300'}`}>
                  <span className="block font-medium">{t.label}</span>
                  <span className="mt-0.5 block text-sm text-ink-500">{t.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-semibold">Imprimer et télécharger</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} disabled={!svg} className="btn-primary"><Printer className="h-4 w-4" />Imprimer l’affiche</button>
              <button type="button" onClick={downloadPng} disabled={!url} className="btn-outline"><Download className="h-4 w-4" />QR code en image</button>
            </div>
            <p className="mt-2 text-sm text-ink-500">Pour un fichier PDF, choisissez « Enregistrer au format PDF » dans la fenêtre d’impression. Format A4 conseillé.</p>
          </section>

          <section>
            <h2 className="font-semibold">Partager le lien</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <a target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`} className="btn-success"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              <button type="button" onClick={share} className="btn-outline"><Share2 className="h-4 w-4" />Partager</button>
              <button type="button" onClick={copy} className="btn-outline">{copied ? <><Check className="h-4 w-4" />Copié</> : <><Copy className="h-4 w-4" />Copier le lien</>}</button>
            </div>
            <p className="mt-2 text-sm text-ink-500">Idéal pour votre statut WhatsApp et votre page Facebook chaque matin, avec le menu du jour.</p>
          </section>
        </div>
      </div>
    </>
  );
}
