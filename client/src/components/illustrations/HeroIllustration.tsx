export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 400"
      className={className}
      role="img"
      aria-labelledby="hero-art-title hero-art-desc"
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
    >
      <title id="hero-art-title">A school with a phone showing a fee balance and a receipt</title>
      <desc id="hero-art-desc">
        A school building with a flag, a stack of books, a coin, a receipt and a phone showing a
        fee balance in shillings.
      </desc>

      <circle cx="240" cy="205" r="170" fill="#1E3A8A" />
      <ellipse cx="240" cy="368" rx="190" ry="16" fill="#172554" />
      <circle cx="96" cy="96" r="4" fill="#93C5FD" />
      <circle cx="430" cy="214" r="3" fill="#5EEAD4" />
      <circle cx="62" cy="232" r="3" fill="#DBEAFE" />

      <polygon points="58,176 170,108 282,176" fill="#93C5FD" />
      <rect x="70" y="172" width="200" height="150" rx="4" fill="#DBEAFE" />
      <line x1="170" y1="108" x2="170" y2="66" stroke="#DBEAFE" strokeWidth="3" />
      <polygon points="170,66 208,77 170,90" fill="#14B8A6" />
      <circle cx="170" cy="150" r="13" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="3" />
      <path
        d="M170 150 V142 M170 150 L177 153"
        stroke="#1E40AF"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="88" y="196" width="38" height="44" rx="3" fill="#93C5FD" />
      <rect x="214" y="196" width="38" height="44" rx="3" fill="#93C5FD" />
      <rect x="88" y="252" width="38" height="44" rx="3" fill="#93C5FD" />
      <rect x="214" y="252" width="38" height="44" rx="3" fill="#93C5FD" />
      <rect x="150" y="258" width="40" height="64" rx="3" fill="#1E40AF" />
      <circle cx="183" cy="292" r="2" fill="#DBEAFE" />
      <rect x="138" y="322" width="64" height="8" rx="2" fill="#93C5FD" />

      <g transform="rotate(6 385 100)">
        <rect x="330" y="58" width="112" height="86" rx="10" fill="#FFFFFF" />
        <circle cx="352" cy="82" r="9" fill="#0F766E" />
        <path
          d="M347 82 l4 4 l7 -8"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <text x="368" y="86" fontSize="12" fontWeight="700" fill="#0F172A">Receipt</text>
        <text x="344" y="108" fontSize="9" fill="#475569">RCT-2026-000003</text>
        <text x="344" y="128" fontSize="13" fontWeight="700" fill="#0F766E">KSh 5,000.00</text>
      </g>

      <rect x="268" y="128" width="134" height="244" rx="22" fill="#0F172A" />
      <rect x="276" y="140" width="118" height="220" rx="15" fill="#F8FAFC" />
      <rect x="315" y="131" width="40" height="5" rx="2.5" fill="#334155" />
      <text x="287" y="165" fontSize="11" fontWeight="700" fill="#1E3A8A">EduFees</text>
      <rect x="286" y="174" width="98" height="64" rx="10" fill="#1E40AF" />
      <text x="296" y="193" fontSize="8.5" fill="#DBEAFE">Balance due</text>
      <text x="296" y="219" fontSize="17" fontWeight="700" fill="#FFFFFF">KSh 19,000</text>
      <text x="296" y="231" fontSize="8" fill="#BFDBFE">Brian, Form 3 West</text>
      <rect x="286" y="248" width="98" height="26" rx="8" fill="#FEF3C7" />
      <text x="296" y="265" fontSize="9" fontWeight="600" fill="#92400E">Brian - Partly paid</text>
      <rect x="286" y="280" width="98" height="26" rx="8" fill="#FEE2E2" />
      <text x="296" y="297" fontSize="9" fontWeight="600" fill="#991B1B">Mary - Overdue</text>
      <rect x="286" y="316" width="98" height="28" rx="8" fill="#0F766E" />
      <text x="335" y="334" fontSize="10" fontWeight="600" fill="#FFFFFF" textAnchor="middle">
        View receipts
      </text>

      <rect x="36" y="322" width="96" height="16" rx="3" fill="#14B8A6" />
      <rect x="44" y="306" width="80" height="16" rx="3" fill="#DBEAFE" />
      <rect x="40" y="290" width="88" height="16" rx="3" fill="#F8FAFC" />
      <rect x="48" y="310" width="28" height="3" rx="1.5" fill="#93C5FD" />
      <rect x="52" y="294" width="30" height="3" rx="1.5" fill="#CBD5E1" />

      <circle cx="252" cy="348" r="24" fill="#0F766E" />
      <circle cx="252" cy="348" r="18" fill="none" stroke="#5EEAD4" strokeWidth="2" />
      <text x="252" y="353" fontSize="12" fontWeight="700" fill="#FFFFFF" textAnchor="middle">KSh</text>
    </svg>
  )
}