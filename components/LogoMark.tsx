/** Symbole KodaResto : le plat chaud du jour. */
export default function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="#0F2E22" />
      <path d="M112 266h288a144 144 0 0 1-288 0z" fill="#C2361E" />
      <rect x="88" y="242" width="336" height="30" rx="15" fill="#FFFFFF" />
      <g fill="none" stroke="#F5B400" strokeWidth="26" strokeLinecap="round">
        <path d="M188 198c-18-22 18-40 0-62" />
        <path d="M256 198c-20-26 20-48 0-84" />
        <path d="M324 198c-18-22 18-40 0-62" />
      </g>
    </svg>
  );
}
