export function GununganEmblem({ className, size = 34 }: { className?: string; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={Math.round(size * 1.52)}
      viewBox="0 0 90 136"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M45 4 C52 22, 70 43, 78 72 C83 90, 77 104, 67 111 L50 111 L50 130 L40 130 L40 111 L23 111 C13 104, 7 90, 12 72 C20 43, 38 22, 45 4 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M45 15 C50 30, 63 48, 69 72 C73 85, 68 96, 60 102 L30 102 C22 96, 17 85, 21 72 C27 48, 40 30, 45 15 Z"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
      />
      <path d="M45 22 L45 101" stroke="currentColor" strokeWidth="1.4" />
      <path d="M45 38 C36 42, 31 49, 28 58 M45 38 C54 42, 59 49, 62 58" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M45 55 C34 59, 27 67, 24 77 M45 55 C56 59, 63 67, 66 77" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M45 73 C36 77, 30 83, 27 91 M45 73 C54 77, 60 83, 63 91" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M32 95 Q45 84 58 95" stroke="currentColor" strokeWidth="1.6" fill="none" />
      <circle cx="45" cy="31" r="3.2" fill="currentColor" />
      <circle cx="36" cy="49" r="2.2" fill="currentColor" />
      <circle cx="54" cy="49" r="2.2" fill="currentColor" />
      <circle cx="33" cy="68" r="2.2" fill="currentColor" />
      <circle cx="57" cy="68" r="2.2" fill="currentColor" />
      <circle cx="37" cy="84" r="1.8" fill="currentColor" />
      <circle cx="53" cy="84" r="1.8" fill="currentColor" />
      <path d="M18 118 Q45 109 72 118" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M26 124 Q45 117 64 124" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  )
}

export function BatikCorner({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 160" fill="none" aria-hidden="true">
      <path d="M4 4 H152 M4 4 V152 M11 11 H116 M11 11 V116" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.6" />
      <path
        d="M11 11 C40 13, 62 28, 70 52 C48 47, 31 32, 11 11 Z"
        stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.16"
      />
      <path
        d="M11 11 C13 40, 28 62, 52 70 C47 48, 32 31, 11 11 Z"
        stroke="currentColor" strokeWidth="1.35" fill="currentColor" fillOpacity="0.16"
      />
      <path
        d="M44 18 C65 15, 88 23, 102 40 C83 43, 64 35, 44 18 Z"
        stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.11"
      />
      <path
        d="M18 44 C15 65, 23 88, 40 102 C43 83, 35 64, 18 44 Z"
        stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.11"
      />
      <path
        d="M84 16 C104 15, 122 22, 134 34 C118 36, 100 30, 84 16 Z"
        stroke="currentColor" strokeWidth="1" fill="currentColor" fillOpacity="0.08"
      />
      <path
        d="M16 84 C15 104, 22 122, 34 134 C36 118, 30 100, 16 84 Z"
        stroke="currentColor" strokeWidth="1" fill="currentColor" fillOpacity="0.08"
      />
      <circle cx="36" cy="36" r="5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="36" cy="36" r="2" fill="currentColor" />
      <circle cx="72" cy="24" r="2.4" fill="currentColor" fillOpacity="0.72" />
      <circle cx="24" cy="72" r="2.4" fill="currentColor" fillOpacity="0.72" />
      <circle cx="58" cy="58" r="3" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="110" cy="22" r="1.8" fill="currentColor" fillOpacity="0.55" />
      <circle cx="22" cy="110" r="1.8" fill="currentColor" fillOpacity="0.55" />
    </svg>
  )
}

export function GebyokCrown({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 360 44" fill="none" aria-hidden="true">
      <path d="M12 22 H122 M238 22 H348" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M128 22 C142 10, 158 8, 174 18 C178 10, 182 10, 186 18 C202 8, 218 10, 232 22 C218 34, 202 36, 186 26 C182 34, 178 34, 174 26 C158 36, 142 34, 128 22 Z"
        stroke="currentColor" strokeWidth="1.3" fill="currentColor" fillOpacity="0.16" />
      <circle cx="180" cy="22" r="3.5" fill="currentColor" />
      <circle cx="114" cy="22" r="2" fill="currentColor" />
      <circle cx="246" cy="22" r="2" fill="currentColor" />
    </svg>
  )
}

export function RingsOrnament({ className }: { className?: string }) {
  return (
    <svg className={className} width="44" height="38" viewBox="0 0 46 38" fill="none" aria-hidden="true">
      <circle cx="17" cy="22" r="10.5" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="29" cy="22" r="10.5" stroke="currentColor" strokeWidth="2.1" />
      <path d="M17 8 L20 12 L17 14 L14 12 Z" fill="currentColor" />
      <path d="M29 6 L33 10.5 L29 13 L25 10.5 Z" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.25" />
    </svg>
  )
}

export function CelebrationOrnament({ className }: { className?: string }) {
  return (
    <svg className={className} width="44" height="38" viewBox="0 0 46 38" fill="none" aria-hidden="true">
      <path d="M12 10 L20 10 L18 20 C17.5 22.5 14.5 22.5 14 20 Z" stroke="currentColor" strokeWidth="1.9" fill="currentColor" fillOpacity="0.14" />
      <path d="M16 22 V31 M12 31 H20" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M26 10 L34 10 L32 20 C31.5 22.5 28.5 22.5 28 20 Z" stroke="currentColor" strokeWidth="1.9" fill="currentColor" fillOpacity="0.14" />
      <path d="M30 22 V31 M26 31 H34" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M23 4 V7 M19 5.5 L20.5 7.5 M27 5.5 L25.5 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function GoldDivider({ className }: { className?: string }) {
  return (
    <svg className={className} width="180" height="18" viewBox="0 0 180 18" fill="none" aria-hidden="true">
      <path d="M4 9 H70 M110 9 H176" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
      <path d="M90 2 L97 9 L90 16 L83 9 Z" stroke="currentColor" strokeWidth="1.3" fill="currentColor" fillOpacity="0.28" />
      <circle cx="74" cy="9" r="2" fill="currentColor" />
      <circle cx="106" cy="9" r="2" fill="currentColor" />
      <circle cx="90" cy="9" r="1.6" fill="currentColor" />
    </svg>
  )
}
