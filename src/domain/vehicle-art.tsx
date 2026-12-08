import React from 'react';
import type {VehicleId} from './fleet';

interface VehicleArtProps {
  vehicleId: VehicleId;
  accent?: string;
  className?: string;
}

/**
 * Clean architectural side-profile vector illustrations for each fleet vehicle.
 * Supports dynamic body accent repainting (e.g. signal orange when unlocked on the key screen).
 */
export const VehicleArt: React.FC<VehicleArtProps> = ({
  vehicleId,
  accent = '#242320',
  className = '',
}) => {
  const glass = '#D8E1E8';
  const wheel = '#171716';
  const rim = '#B8B4AC';

  switch (vehicleId) {
    case 'van':
      return (
        <svg viewBox="0 0 260 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="130" cy="88" rx="108" ry="6" fill="rgba(20,20,19,0.10)" />
          {/* Cargo body */}
          <path
            d="M28 76 L28 24 Q28 18 35 18 L174 18 Q186 18 196 28 L216 46 L232 52 Q238 55 238 62 L238 76 Z"
            fill={accent}
          />
          {/* Cargo rib accent */}
          <line x1="42" y1="54" x2="176" y2="54" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <line x1="178" y1="22" x2="178" y2="74" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          {/* Cab window */}
          <path d="M184 26 L195 26 L211 45 L184 45 Z" fill={glass} />
          {/* Headlight & taillight */}
          <rect x="231" y="57" width="7" height="7" rx="1.5" fill="#FFF2D6" />
          <rect x="28" y="54" width="5" height="14" rx="1" fill="#E63946" />
          {/* Wheels */}
          <circle cx="72" cy="76" r="14" fill={wheel} />
          <circle cx="72" cy="76" r="7" fill={rim} />
          <circle cx="204" cy="76" r="14" fill={wheel} />
          <circle cx="204" cy="76" r="7" fill={rim} />
        </svg>
      );

    case 'minivan':
      return (
        <svg viewBox="0 0 260 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="130" cy="88" rx="106" ry="6" fill="rgba(20,20,19,0.10)" />
          {/* Body */}
          <path
            d="M28 76 L32 34 Q35 24 48 24 L172 24 Q186 24 198 36 L214 48 L230 53 Q236 56 236 63 L236 76 Z"
            fill={accent}
          />
          {/* Panoramic windows */}
          <path d="M46 32 L100 32 L100 49 L42 49 Z" fill={glass} />
          <rect x="106" y="32" width="54" height="17" rx="2" fill={glass} />
          <path d="M166 32 L184 32 L204 49 L166 49 Z" fill={glass} />
          {/* Sliding door track */}
          <line x1="60" y1="54" x2="154" y2="54" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
          {/* Lights */}
          <rect x="228" y="58" width="8" height="6" rx="1.5" fill="#FFF2D6" />
          <rect x="28" y="54" width="5" height="12" rx="1" fill="#E63946" />
          {/* Wheels */}
          <circle cx="70" cy="76" r="13.5" fill={wheel} />
          <circle cx="70" cy="76" r="7" fill={rim} />
          <circle cx="198" cy="76" r="13.5" fill={wheel} />
          <circle cx="198" cy="76" r="7" fill={rim} />
        </svg>
      );

    case 'cabrio':
      return (
        <svg viewBox="0 0 260 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="130" cy="88" rx="106" ry="6" fill="rgba(20,20,19,0.10)" />
          {/* Open-top sports silhouette */}
          <path
            d="M26 74 Q24 62 34 55 L68 50 L102 48 L150 48 L172 34 L177 35 L164 49 L214 53 Q234 56 236 66 L236 75 Z"
            fill={accent}
          />
          {/* Rollbar & headrest */}
          <path d="M104 48 L108 38 L116 38 L118 48 Z" fill="#1F1F1D" />
          {/* Raked windshield */}
          <path d="M150 48 L171 33 L176 35 L158 49 Z" fill={glass} />
          {/* Side intake & contour */}
          <path d="M88 64 L162 64" stroke="rgba(255,255,255,0.24)" strokeWidth="2" strokeLinecap="round" />
          {/* Lights */}
          <ellipse cx="229" cy="61" rx="6" ry="3.5" fill="#FFF2D6" />
          <rect x="26" y="59" width="8" height="4" rx="1.5" fill="#E63946" />
          {/* Wheels */}
          <circle cx="70" cy="75" r="14" fill={wheel} />
          <circle cx="70" cy="75" r="8" fill={rim} />
          <circle cx="194" cy="75" r="14" fill={wheel} />
          <circle cx="194" cy="75" r="8" fill={rim} />
        </svg>
      );

    case 'formula':
      return (
        <svg viewBox="0 0 260 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="130" cy="88" rx="112" ry="5" fill="rgba(20,20,19,0.12)" />
          {/* Rear wing */}
          <path d="M22 36 L44 36 L46 66 L36 66 L34 45 L22 45 Z" fill="#1A1A19" />
          {/* Aero chassis */}
          <path
            d="M42 68 L58 50 L98 46 L112 35 L134 38 L142 52 L212 58 L244 69 L244 74 L42 74 Z"
            fill={accent}
          />
          {/* Halo & helmet */}
          <circle cx="122" cy="48" r="6" fill="#FF5F00" />
          <path d="M114 48 Q128 38 144 50" stroke="#171716" strokeWidth="2.5" fill="none" />
          {/* Front wing */}
          <rect x="218" y="69" width="28" height="5" rx="2" fill="#1A1A19" />
          {/* Exposed racing tyres */}
          <circle cx="62" cy="73" r="15.5" fill={wheel} />
          <circle cx="62" cy="73" r="8" fill={rim} />
          <circle cx="198" cy="74" r="14.5" fill={wheel} />
          <circle cx="198" cy="74" r="7.5" fill={rim} />
        </svg>
      );

    case 'coupe':
    default:
      return (
        <svg viewBox="0 0 260 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="130" cy="88" rx="108" ry="6" fill="rgba(20,20,19,0.10)" />
          {/* Fastback sports coupe body */}
          <path
            d="M24 75 L26 57 Q28 50 42 48 L72 46 L104 30 Q122 26 154 29 L186 47 L224 52 Q236 55 236 64 L236 75 Z"
            fill={accent}
          />
          {/* Greenhouse */}
          <path d="M84 46 L108 33 Q126 31 150 33 L174 47 Z" fill={glass} />
          <line x1="132" y1="32" x2="130" y2="47" stroke={accent} strokeWidth="2.5" />
          {/* Shoulder crease */}
          <line x1="42" y1="58" x2="212" y2="59" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
          {/* Lights */}
          <path d="M224 57 L235 59 L235 63 L224 62 Z" fill="#FFF2D6" />
          <rect x="25" y="56" width="9" height="4.5" rx="1.5" fill="#E63946" />
          {/* Wheels */}
          <circle cx="68" cy="75" r="14" fill={wheel} />
          <circle cx="68" cy="75" r="8" fill={rim} />
          <circle cx="194" cy="75" r="14" fill={wheel} />
          <circle cx="194" cy="75" r="8" fill={rim} />
        </svg>
      );
  }
};
