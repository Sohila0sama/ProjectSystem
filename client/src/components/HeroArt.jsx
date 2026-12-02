/** Flat illustration for the home page: study things in a soft circle. */
export default function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 480 480" role="img" aria-label="A backpack, a laptop on a stack of books and a graduation cap">
      <circle cx="240" cy="250" r="214" fill="#f3e9dd" />
      <ellipse cx="240" cy="392" rx="170" ry="14" fill="#e6d6c2" />

      {/* sparkles */}
      <g stroke="#e0a45e" strokeWidth="3" strokeLinecap="round">
        <path d="M78 130v16M70 138h16" />
        <path d="M410 110v14M403 117h14" />
        <path d="M420 250v10M415 255h10" />
      </g>

      {/* backpack */}
      <rect x="62" y="208" width="130" height="176" rx="42" fill="#e0a45e" />
      <rect x="78" y="302" width="98" height="68" rx="16" fill="#cf8f45" />
      <path d="M88 322h78" stroke="#a9651f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="127" cy="322" r="5" fill="#faf3ec" />
      <path d="M80 250c10-12 24-18 47-18s37 6 47 18" stroke="#cf8f45" strokeWidth="6" strokeLinecap="round" fill="none" />

      {/* graduation cap */}
      <path d="M92 176l35-15 35 15-35 15z" fill="#3a3836" />
      <path d="M106 186v14c0 6 10 11 21 11s21-5 21-11v-14l-21 9z" fill="#55524f" />
      <path d="M162 176v26" stroke="#e0a45e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="162" cy="206" r="5" fill="#e0a45e" />

      {/* books */}
      <rect x="222" y="352" width="222" height="30" rx="5" fill="#3a3836" />
      <rect x="232" y="358" width="198" height="6" rx="3" fill="#faf3ec" opacity=".85" />
      <rect x="230" y="326" width="196" height="27" rx="5" fill="#8fa88a" />
      <rect x="240" y="332" width="172" height="5" rx="2.5" fill="#faf3ec" opacity=".85" />
      <rect x="238" y="302" width="180" height="25" rx="5" fill="#f2b8a0" />
      <rect x="248" y="308" width="156" height="5" rx="2.5" fill="#faf3ec" opacity=".85" />

      {/* laptop */}
      <rect x="248" y="168" width="168" height="120" rx="10" fill="#3a3836" />
      <rect x="258" y="178" width="148" height="100" rx="4" fill="#faf3ec" />
      <rect x="270" y="192" width="70" height="8" rx="4" fill="#e0a45e" />
      <rect x="270" y="210" width="118" height="6" rx="3" fill="#e6d6c2" />
      <rect x="270" y="224" width="96" height="6" rx="3" fill="#e6d6c2" />
      <rect x="270" y="244" width="46" height="18" rx="4" fill="#3a3836" />
      <path d="M234 288h196l12 14H222z" fill="#cfc6bb" />
    </svg>
  );
}
