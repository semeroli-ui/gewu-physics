export default function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="lg-core" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#d9fff6" />
          <stop offset="55%" stopColor="#3ee6c4" />
          <stop offset="100%" stopColor="#0e5f50" />
        </radialGradient>
        <linearGradient id="lg-orbit" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9ffbe8" />
          <stop offset="100%" stopColor="#1aa78b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="13" fill="#07090c" />
      <rect x="1" y="1" width="62" height="62" rx="12" fill="none" stroke="#1b2531" strokeWidth="1.5" />
      <g fill="none" stroke="url(#lg-orbit)" strokeWidth="2.4">
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(28 32 32)" />
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(148 32 32)" />
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(268 32 32)" />
      </g>
      <circle cx="32" cy="32" r="5.2" fill="url(#lg-core)" />
      <circle cx="48" cy="19" r="2.7" fill="#c9fff2" />
      <circle cx="17" cy="45" r="2.7" fill="#3ee6c4" />
      <circle cx="43" cy="48" r="2" fill="#7ff5dd" />
    </svg>
  )
}
