import { useState } from 'react';
import type { IllustrationKind } from '../types/wishlist';

interface ProductArtworkProps {
  illustration: IllustrationKind;
  imageUrl?: string;
  alt: string;
}

function renderSvgArtwork(kind: IllustrationKind) {
  switch (kind) {
    case 'guitar':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#F5EDE3" />
          <circle cx="315" cy="60" r="46" fill="#EBD8C3" />
          <path
            d="M150 185c-28 0-48-19-48-43 0-16 10-28 20-35 9-6 14-14 14-23 0-16 14-28 31-28 19 0 33 13 33 30 0 9 5 16 12 22 12 10 18 22 18 36 0 24-21 41-50 41h-30z"
            fill="#C77D55"
            stroke="#3C2A21"
            strokeWidth="3"
          />
          <circle cx="168" cy="134" r="18" fill="#4A2E20" stroke="#F5EDE3" strokeWidth="3" />
          <rect x="155" y="162" width="26" height="7" rx="3" fill="#3C2A21" />
          <path d="M164 58L285 28l6 15-120 30z" fill="#8C5236" stroke="#3C2A21" strokeWidth="2.5" />
          <line x1="168" y1="70" x2="288" y2="40" stroke="#FAF7F2" strokeWidth="1.5" />
          <line x1="168" y1="64" x2="286" y2="34" stroke="#FAF7F2" strokeWidth="1.2" />
          <circle cx="298" cy="27" r="3" fill="#3C2A21" />
          <circle cx="305" cy="36" r="3" fill="#3C2A21" />
          <path d="M90 198h220" stroke="#D4C2AE" strokeWidth="2" strokeDasharray="5 6" />
        </svg>
      );
    case 'monitor':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#EAEFEF" />
          <circle cx="88" cy="65" r="42" fill="#D5E2E0" />
          <rect x="86" y="46" width="228" height="134" rx="12" fill="#25282A" stroke="#181A1B" strokeWidth="3" />
          <rect x="98" y="58" width="204" height="110" rx="6" fill="#386457" />
          <path d="M118 144c26-34 52-42 78-22 24 19 50 10 86-38" stroke="#F4D7A7" strokeWidth="4" strokeLinecap="round" />
          <rect x="116" y="72" width="54" height="18" rx="9" fill="rgba(255,255,255,0.22)" />
          <text x="143" y="85" textAnchor="middle" fill="#FAF7F2" fontSize="11" fontWeight="700">
            120 Hz
          </text>
          <path d="M188 180h24l8 28h-40l8-28z" fill="#464A4D" />
          <rect x="148" y="206" width="104" height="8" rx="4" fill="#2F3336" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#F4EFE8" />
          <rect x="128" y="54" width="144" height="148" rx="14" fill="#D8CEC2" stroke="#3C352E" strokeWidth="3" />
          <rect x="144" y="70" width="112" height="36" rx="6" fill="#3C352E" />
          <circle cx="172" cy="88" r="7" fill="#C49A6C" />
          <circle cx="200" cy="88" r="7" fill="#FAF7F2" />
          <circle cx="228" cy="88" r="7" fill="#A1523C" />
          <rect x="182" y="106" width="36" height="16" rx="4" fill="#5D534A" />
          <path d="M174 148h52v32c0 10-10 18-26 18s-26-8-26-18v-32z" fill="#FAF7F2" stroke="#3C352E" strokeWidth="2.5" />
          <path d="M226 154h10c6 0 10 4 10 10s-4 10-10 10h-10" stroke="#3C352E" strokeWidth="2.5" />
          <path d="M192 134c0-6 6-8 6-14M208 134c0-6 6-8 6-14" stroke="#A1523C" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dining':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#F5EFE6" />
          <circle cx="310" cy="68" r="40" fill="#E9DEC9" />
          <rect x="92" y="114" width="216" height="16" rx="5" fill="#9C6644" stroke="#3D2B1F" strokeWidth="2.5" />
          <path d="M116 130l-8 72M284 130l8 72M138 130l-4 58M262 130l4 58" stroke="#6F452B" strokeWidth="7" strokeLinecap="round" />
          <path d="M180 114c0-16 8-28 20-28s20 12 20 28" fill="#2C5E4F" stroke="#1E3F35" strokeWidth="2" />
          <path d="M195 86c-6-12-16-16-22-14M203 86c4-14 14-20 22-18" stroke="#2C5E4F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'washer':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#EEF1F0" />
          <rect x="136" y="44" width="128" height="164" rx="14" fill="#FFFFFF" stroke="#2F3735" strokeWidth="3" />
          <line x1="136" y1="80" x2="264" y2="80" stroke="#D4DDD9" strokeWidth="2.5" />
          <rect x="152" y="56" width="38" height="12" rx="4" fill="#D4DDD9" />
          <circle cx="236" cy="62" r="8" fill="#A1523C" />
          <circle cx="200" cy="142" r="40" fill="#E3ECE9" stroke="#2F3735" strokeWidth="3" />
          <circle cx="200" cy="142" r="27" fill="#C7DCD6" stroke="#2C5E4F" strokeWidth="2" />
          <path d="M178 144c10-8 20 8 44-4" stroke="#2C5E4F" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#F8F1E7" />
          <path d="M150 112l24-56h52l24 56H150z" fill="#F4D7A7" stroke="#5A4632" strokeWidth="2.5" />
          <path d="M140 112c20 42 100 42 120 0" fill="rgba(244, 215, 167, 0.32)" />
          <line x1="200" y1="112" x2="200" y2="204" stroke="#5A4632" strokeWidth="4" />
          <ellipse cx="200" cy="206" rx="38" ry="8" fill="#8C6D4F" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 400 250" fill="none" aria-hidden="true" className="artwork-svg">
          <rect width="400" height="250" fill="#F4ECE2" />
          <rect x="132" y="96" width="136" height="104" rx="10" fill="#E7D8C5" stroke="#4D3E33" strokeWidth="3" />
          <rect x="124" y="76" width="152" height="28" rx="7" fill="#A1523C" stroke="#4D3E33" strokeWidth="2.5" />
          <rect x="190" y="76" width="20" height="124" fill="#C49A6C" />
          <path d="M200 76c-18-24-44-16-36 0h36zm0 0c18-24 44-16 36 0h-36z" fill="#C49A6C" stroke="#4D3E33" strokeWidth="2" />
        </svg>
      );
  }
}

export function ProductArtwork({ illustration, imageUrl, alt }: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return renderSvgArtwork(illustration);
}
