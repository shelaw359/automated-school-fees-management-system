export function ParentIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 320"
      className={className}
      role="img"
      aria-labelledby="parent-art-title parent-art-desc"
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
    >
      <title id="parent-art-title">A parent's phone showing two children and their fee balances</title>
      <desc id="parent-art-desc">
        A phone with a combined balance, a list of two children with payment status, and floating
        notices for a reminder and a verified payment.
      </desc>

      <circle cx="180" cy="160" r="132" fill="#1E3A8A" />
      <circle cx="40" cy="250" r="4" fill="#93C5FD" />
      <circle cx="326" cy="48" r="3" fill="#5EEAD4" />

      <rect x="105" y="26" width="150" height="266" rx="22" fill="#0F172A" />
      <rect x="113" y="38" width="134" height="242" rx="16" fill="#F8FAFC" />
      <rect x="161" y="29" width="38" height="5" rx="2.5" fill="#334155" />

      <text x="125" y="62" fontSize="11" fontWeight="700" fill="#1E3A8A">Welcome, Jane</text>
      <rect x="123" y="72" width="114" height="58" rx="10" fill="#1E40AF" />
      <text x="133" y="90" fontSize="8" fill="#DBEAFE">Combined balance</text>
      <text x="133" y="114" fontSize="17" fontWeight="700" fill="#FFFFFF">KSh 46,500</text>

      <rect x="123" y="140" width="114" height="44" rx="10" fill="#FFFFFF" stroke="#E2E8F0" />
      <circle cx="143" cy="162" r="11" fill="#CCFBF1" />
      <text x="143" y="166" fontSize="11" fontWeight="700" fill="#0F766E" textAnchor="middle">B</text>
      <text x="160" y="158" fontSize="10" fontWeight="700" fill="#0F172A">Brian</text>
      <text x="160" y="171" fontSize="8" fill="#475569">Form 3 West</text>
      <rect x="198" y="154" width="33" height="15" rx="7.5" fill="#FEF3C7" />
      <text x="214.5" y="165" fontSize="7" fontWeight="600" fill="#92400E" textAnchor="middle">Partly</text>

      <rect x="123" y="192" width="114" height="44" rx="10" fill="#FFFFFF" stroke="#E2E8F0" />
      <circle cx="143" cy="214" r="11" fill="#CCFBF1" />
      <text x="143" y="218" fontSize="11" fontWeight="700" fill="#0F766E" textAnchor="middle">M</text>
      <text x="160" y="210" fontSize="10" fontWeight="700" fill="#0F172A">Mary</text>
      <text x="160" y="223" fontSize="8" fill="#475569">Form 1 East</text>
      <rect x="198" y="206" width="33" height="15" rx="7.5" fill="#FEE2E2" />
      <text x="214.5" y="217" fontSize="7" fontWeight="600" fill="#991B1B" textAnchor="middle">Overdue</text>

      <rect x="123" y="246" width="114" height="24" rx="12" fill="#0F766E" />
      <text x="180" y="262" fontSize="9" fontWeight="600" fill="#FFFFFF" textAnchor="middle">View receipts</text>

      <g transform="rotate(-6 75 92)">
        <rect x="24" y="62" width="104" height="52" rx="10" fill="#FFFFFF" />
        <circle cx="44" cy="82" r="9" fill="#CCFBF1" />
        <path
          d="M44 76 a4 4 0 0 1 4 4 v3 l2 3 h-12 l2 -3 v-3 a4 4 0 0 1 4 -4 z"
          fill="#0F766E"
        />
        <text x="58" y="80" fontSize="9" fontWeight="700" fill="#0F172A">Reminder</text>
        <text x="58" y="92" fontSize="8" fill="#475569">KSh 19,000 due</text>
        <text x="36" y="106" fontSize="7.5" fill="#475569">Sent every 7 days</text>
      </g>

      <g transform="rotate(5 292 210)">
        <rect x="238" y="186" width="112" height="52" rx="10" fill="#FFFFFF" />
        <circle cx="258" cy="206" r="9" fill="#0F766E" />
        <path
          d="M253 206 l3.5 3.5 l6 -7"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <text x="272" y="204" fontSize="9" fontWeight="700" fill="#0F172A">Payment verified</text>
        <text x="272" y="216" fontSize="8" fill="#475569">Receipt issued</text>
        <text x="250" y="230" fontSize="7.5" fill="#475569">RCT-2026-000003</text>
      </g>
    </svg>
  )
}