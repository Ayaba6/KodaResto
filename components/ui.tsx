import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import LogoMark from './LogoMark';

export function Logo({ dark = false, href = '/' }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="KodaResto, accueil">
      <LogoMark className={`h-8 w-8 shrink-0 rounded-[7px] ${dark ? 'ring-1 ring-white/20' : ''}`} />
      <span className={`font-display text-[19px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink-900'}`}>
        Koda<span className={dark ? 'text-mangue-400' : 'text-piment-600'}>Resto</span>
      </span>
    </Link>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink-100 pb-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export type Tone = 'piment' | 'mangue' | 'ok' | 'forest' | 'solid';

const TONES: Record<Tone, { card: string; chip: string; label: string; value: string; hint: string }> = {
  piment: { card: 'border-piment-100 bg-gradient-to-br from-piment-50 to-white', chip: 'bg-piment-600 text-white', label: 'text-ink-600', value: 'text-ink-900', hint: 'text-ink-500' },
  mangue: { card: 'border-mangue-200 bg-gradient-to-br from-mangue-50 to-white', chip: 'bg-mangue-400 text-ink-900', label: 'text-ink-600', value: 'text-ink-900', hint: 'text-ink-500' },
  ok: { card: 'border-ok-600/15 bg-gradient-to-br from-ok-50 to-white', chip: 'bg-ok-600 text-white', label: 'text-ink-600', value: 'text-ink-900', hint: 'text-ink-500' },
  forest: { card: 'border-ink-100 bg-gradient-to-br from-ink-50 to-white', chip: 'bg-ink-900 text-mangue-400', label: 'text-ink-600', value: 'text-ink-900', hint: 'text-ink-500' },
  solid: { card: 'pagne border-ink-900 bg-ink-900', chip: 'bg-mangue-400 text-ink-900', label: 'text-ink-200', value: 'text-mangue-300', hint: 'text-ink-300' },
};

export function StatCard({ icon: Icon, label, value, hint, tone = 'forest' }: { icon: LucideIcon; label: string; value: string; hint?: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <div className={`rounded-lg border p-4 sm:p-5 ${t.card}`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[13px] font-medium leading-snug sm:text-sm ${t.label}`}>{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.chip}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className={`num mt-2 break-words font-display text-2xl font-bold tracking-tight sm:text-[1.75rem] ${t.value}`}>{value}</p>
      {hint && <p className={`mt-1 text-xs ${t.hint}`}>{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-50 text-ink-400"><Icon className="h-5 w-5" /></span>
      <p className="mt-3 font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Notice({ tone = 'info', icon: Icon, children }: { tone?: 'info' | 'warn' | 'danger' | 'ok'; icon?: LucideIcon; children: React.ReactNode }) {
  const tones = {
    info: 'border-ink-200 bg-ink-50 text-ink-700',
    warn: 'border-warn-600/30 bg-warn-50 text-warn-700',
    danger: 'border-red-200 bg-red-50 text-red-800',
    ok: 'border-ok-600/30 bg-ok-50 text-ok-700',
  } as const;
  return (
    <div className={`flex gap-3 rounded-lg border p-4 text-sm ${tones[tone]}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
