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

export function StatCard({ icon: Icon, label, value, hint }: { icon: LucideIcon; label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] leading-snug text-ink-500 sm:text-sm">{label}</p>
        <Icon className="h-4 w-4 shrink-0 text-ink-300" />
      </div>
      <p className="num mt-2 break-words text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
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
