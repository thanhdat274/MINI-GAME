import React from 'react'

export default function PinballCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#120a2e' }}>
      <defs>
        <linearGradient id="pb-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b0f47" />
          <stop offset="100%" stopColor="#09061a" />
        </linearGradient>
        <radialGradient id="pb-glow-pink" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff2e97" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ff2e97" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pb-glow-cyan" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pb-glow-gold" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe600" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffe600" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pb-steel" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#d8e6f8" />
          <stop offset="78%" stopColor="#7a8ca8" />
          <stop offset="100%" stopColor="#354156" />
        </radialGradient>
      </defs>

      {/* Playfield backdrop */}
      <rect width="260" height="156" fill="url(#pb-bg)" />

      {/* Subtle neon perspective grid */}
      <g stroke="#39267a" strokeWidth="1" opacity="0.55">
        <path d="M22 156L52 12M65 156L84 12M130 156V12M195 156L176 12M238 156L208 12" />
        <path d="M28 42h204M20 74h220M12 108h236M6 140h248" />
      </g>

      {/* Playfield arch & rails */}
      <path
        d="M28 156V60A102 50 0 0 1 232 60v96"
        fill="none"
        stroke="#00f0ff"
        strokeWidth="4"
        opacity="0.9"
      />
      <path d="M210 52v104" stroke="#7444eb" strokeWidth="3" />

      {/* V U I rollover lights */}
      <g fontSize="11" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">
        <rect x="86" y="18" width="20" height="16" rx="5" fill="#ff2e97" opacity="0.9" />
        <text x="96" y="30" fill="#fff">V</text>
        <rect x="112" y="16" width="20" height="16" rx="5" fill="#ffe600" />
        <text x="122" y="28" fill="#18122b">U</text>
        <rect x="138" y="18" width="20" height="16" rx="5" fill="#00f0ff" />
        <text x="148" y="30" fill="#18122b">I</text>
      </g>

      {/* Glowing bumper halos */}
      <circle cx="88" cy="64" r="24" fill="url(#pb-glow-pink)" />
      <circle cx="162" cy="62" r="24" fill="url(#pb-glow-cyan)" />
      <circle cx="125" cy="94" r="24" fill="url(#pb-glow-gold)" />

      {/* 3 Round bumpers */}
      <g stroke="#201d35" strokeWidth="3">
        <circle cx="88" cy="64" r="14" fill="#ff2e97" />
        <circle cx="88" cy="64" r="7" fill="#fff0f8" stroke="none" />
        <circle cx="162" cy="62" r="14" fill="#00f0ff" />
        <circle cx="162" cy="62" r="7" fill="#e6fdff" stroke="none" />
        <circle cx="125" cy="94" r="14" fill="#ffe600" />
        <circle cx="125" cy="94" r="7" fill="#fffbe0" stroke="none" />
      </g>

      {/* Side drop targets */}
      <g fill="#ff7b00" stroke="#fff3d6" strokeWidth="1.5">
        <rect x="36" y="64" width="6" height="13" rx="2" />
        <rect x="36" y="81" width="6" height="13" rx="2" />
        <rect x="36" y="98" width="6" height="13" rx="2" />
      </g>

      {/* Slingshot triangles */}
      <g fill="#2b1b5e" stroke="#00f0ff" strokeWidth="2.5" strokeLinejoin="round">
        <polygon points="48,104 48,128 74,136" />
        <polygon points="196,104 196,128 170,136" />
      </g>

      {/* Dual red flippers */}
      <g stroke="#201d35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M68 138l42 10a5 5 0 0 1-2 9l-42-8a7 7 0 0 1 2-11z" fill="#ff2e54" />
        <circle cx="71" cy="143" r="4" fill="#ffe600" stroke="none" />
        <path d="M178 138l-42 10a5 5 0 0 0 2 9l42-8a7 7 0 0 0-2-11z" fill="#ff2e54" />
        <circle cx="175" cy="143" r="4" fill="#ffe600" stroke="none" />
      </g>

      {/* Plunger spring */}
      <rect x="218" y="124" width="8" height="30" rx="3" fill="#ffda50" stroke="#201d35" strokeWidth="2" />

      {/* Motion trail + Chrome steel ball */}
      <path d="M104 74L142 118" stroke="#00f0ff" strokeWidth="5" strokeLinecap="round" opacity="0.32" />
      <circle cx="144" cy="118" r="10.5" fill="url(#pb-steel)" stroke="#201d35" strokeWidth="2" />
      <circle cx="140.5" cy="114.5" r="2.8" fill="#ffffff" />
    </svg>
  )
}
