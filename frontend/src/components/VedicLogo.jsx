import React from 'react';
import { resolveAssetUrl } from '../api';

export default function VedicLogo({ logoUrl, size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-11 h-11',
    md: 'w-16 h-16',
    lg: 'w-32 h-36'
  };

  const sizeClass = sizes[size] || sizes.md;

  if (logoUrl) {
    return (
      <div
        className={`${sizeClass} rounded-xl overflow-hidden shadow-md border-2 border-[#d4af37] bg-white flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={resolveAssetUrl(logoUrl)}
          alt="Competition Logo"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`${sizeClass} shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 120 136"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md"
        aria-label="Vedic Mathematics National Competition Logo"
      >
        <defs>
          <linearGradient id="crimsonGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9e1b1b" />
            <stop offset="55%" stopColor="#7a0d0d" />
            <stop offset="100%" stopColor="#4f0606" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>
        </defs>

        {/* Outer crimson badge */}
        <rect
          x="4"
          y="4"
          width="112"
          height="128"
          rx="14"
          fill="url(#crimsonGrad)"
          stroke="url(#goldGrad)"
          strokeWidth="4"
        />

        {/* Inner ornate gold frame */}
        <rect
          x="11"
          y="11"
          width="98"
          height="74"
          rx="8"
          fill="none"
          stroke="url(#goldGrad)"
          strokeWidth="1.8"
          opacity="0.9"
        />

        {/* Central lotus & math symbols */}
        <g transform="translate(60, 46)">
          {/* Stem */}
          <path d="M0,22 L0,-4" stroke="url(#goldGrad)" strokeWidth="2.5" strokeLinecap="round" />

          {/* Open book base */}
          <path
            d="M-26,20 Q-13,12 0,20 Q13,12 26,20"
            fill="none"
            stroke="url(#goldGrad)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M-22,25 Q-11,18 0,24 Q11,18 22,25"
            fill="none"
            stroke="url(#goldGrad)"
            strokeWidth="1.6"
            opacity="0.8"
            strokeLinecap="round"
          />

          {/* Top center petal (pi) */}
          <path
            d="M0,-28 C9,-22 10,-10 0,-2 C-10,-10 -9,-22 0,-28 Z"
            fill="url(#goldGrad)"
          />
          <text
            x="0"
            y="-12"
            textAnchor="middle"
            fill="#6b0a0a"
            fontSize="11"
            fontWeight="800"
            fontFamily="Georgia, serif"
          >
            π
          </text>

          {/* Upper left petal (+) */}
          <path
            d="M-4,-4 C-16,-6 -24,-15 -22,-22 C-14,-22 -6,-14 -4,-4 Z"
            fill="url(#goldGrad)"
          />
          <text x="-14" y="-11" textAnchor="middle" fill="#6b0a0a" fontSize="10" fontWeight="800">
            +
          </text>

          {/* Upper right petal (sqrt) */}
          <path
            d="M4,-4 C16,-6 24,-15 22,-22 C14,-22 6,-14 4,-4 Z"
            fill="url(#goldGrad)"
          />
          <text x="14" y="-11" textAnchor="middle" fill="#6b0a0a" fontSize="9.5" fontWeight="800">
            √
          </text>

          {/* Lower left petal (x) */}
          <path
            d="M-4,6 C-17,8 -27,2 -28,-6 C-19,-8 -9,-2 -4,6 Z"
            fill="url(#goldGrad)"
          />
          <text x="-17" y="2" textAnchor="middle" fill="#6b0a0a" fontSize="9.5" fontWeight="800">
            ×
          </text>

          {/* Lower right petal (div) */}
          <path
            d="M4,6 C17,8 27,2 28,-6 C19,-8 9,-2 4,6 Z"
            fill="url(#goldGrad)"
          />
          <text x="17" y="2" textAnchor="middle" fill="#6b0a0a" fontSize="10" fontWeight="800">
            ÷
          </text>
        </g>

        {/* Bottom text */}
        <text
          x="60"
          y="104"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="19"
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="0.5"
        >
          Vedic
        </text>
        <text
          x="60"
          y="117"
          textAnchor="middle"
          fill="#facc15"
          fontSize="9"
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="1.2"
        >
          MATHEMATICS
        </text>
        <line x1="22" y1="121" x2="98" y2="121" stroke="#facc15" strokeWidth="0.7" opacity="0.6" />
        <text
          x="60"
          y="128"
          textAnchor="middle"
          fill="#fde68a"
          fontSize="5.2"
          fontWeight="600"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="0.8"
        >
          NATIONAL COMPETITION
        </text>
      </svg>
    </div>
  );
}

