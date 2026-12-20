import { getPlaceImageEntry } from '../../utils/placeImages';

/**
 * Hand-drawn editorial hero illustration of a route, skyline silhouettes,
 * coffee/park cues, and bobbing friend pins — built in pure inline SVG
 * using Warm Editorial CSS variables.
 */
export const HeroRouteIllustration = ({ className = '' }) => (
  <svg
    viewBox="0 0 380 250"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Hand-drawn map showing friends meeting at a central spot"
  >
    {/* Paper card backdrop */}
    <rect
      x="12"
      y="14"
      width="356"
      height="222"
      rx="20"
      fill="var(--bg-surface)"
      stroke="var(--border-strong)"
      strokeWidth="1.2"
    />

    {/* Soft hillside / skyline shapes */}
    <path
      d="M12 186 Q88 150 162 178 T368 164 V216 A20 20 0 0 1 348 236 H32 A20 20 0 0 1 12 216 Z"
      fill="var(--accent-olive-soft)"
    />
    <path
      d="M24 198 H56 V152 H72 V170 H92 V138 H114 V198"
      stroke="var(--stroke-sand)"
      strokeWidth="1.3"
      strokeLinejoin="round"
      opacity="0.7"
    />
    <path
      d="M262 198 V146 H284 V162 H302 V128 H324 V168 H344 V198"
      stroke="var(--stroke-sand)"
      strokeWidth="1.3"
      strokeLinejoin="round"
      opacity="0.7"
    />

    {/* Topographic contour arcs */}
    <path
      d="M36 62 C98 28, 178 96, 250 56 S338 82, 356 64"
      stroke="var(--stroke-sand)"
      strokeWidth="1"
      opacity="0.45"
    />
    <path
      d="M34 108 C110 74, 170 140, 260 100 S328 118, 356 106"
      stroke="var(--stroke-sand)"
      strokeWidth="1"
      opacity="0.4"
    />

    {/* Self-drawing route connecting friends to midpoint */}
    <path
      d="M78 82 Q132 104 190 128"
      stroke="var(--accent-terracotta)"
      strokeWidth="2"
      strokeLinecap="round"
      className="route-draw-loop"
    />
    <path
      d="M300 78 Q246 98 190 128"
      stroke="var(--accent-olive)"
      strokeWidth="2"
      strokeLinecap="round"
      className="route-draw-loop"
      style={{ animationDelay: '0.8s' }}
    />
    <path
      d="M128 194 Q158 164 190 128"
      stroke="var(--accent-terracotta)"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="route-draw-loop"
      style={{ animationDelay: '1.5s' }}
    />

    {/* Radius ripple at central spot */}
    <circle
      cx="190"
      cy="128"
      r="16"
      fill="var(--accent-terracotta-soft)"
      stroke="var(--accent-terracotta)"
      strokeWidth="1"
      className="radius-pulse-ring"
      style={{ transformOrigin: '190px 128px' }}
    />

    {/* Central winning pin */}
    <g className="empty-float-tile">
      <circle
        cx="190"
        cy="128"
        r="12"
        fill="var(--accent-terracotta)"
        stroke="var(--bg-surface)"
        strokeWidth="2.5"
      />
      <circle cx="190" cy="128" r="3.5" fill="var(--bg-surface)" />
      <rect
        x="146"
        y="148"
        width="88"
        height="22"
        rx="11"
        fill="var(--bg-raised)"
        stroke="var(--accent-terracotta-border)"
        strokeWidth="1.1"
      />
      <text
        x="190"
        y="162.5"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="9.5"
        fontWeight="600"
        fontFamily="DM Sans, sans-serif"
      >
        Meet in middle
      </text>
    </g>

    {/* Friend pin A */}
    <g className="empty-drift-dot-a">
      <circle
        cx="78"
        cy="82"
        r="14"
        fill="var(--bg-surface)"
        stroke="var(--accent-olive)"
        strokeWidth="1.6"
      />
      <circle cx="78" cy="78" r="3.5" fill="var(--accent-olive)" />
      <path d="M71 88 Q78 82 85 88" stroke="var(--accent-olive)" strokeWidth="1.5" strokeLinecap="round" />
    </g>

    {/* Friend pin B */}
    <g className="empty-drift-dot-b">
      <circle
        cx="300"
        cy="78"
        r="14"
        fill="var(--bg-surface)"
        stroke="var(--accent-terracotta)"
        strokeWidth="1.6"
      />
      <circle cx="300" cy="74" r="3.5" fill="var(--accent-terracotta)" />
      <path d="M293 84 Q300 78 307 84" stroke="var(--accent-terracotta)" strokeWidth="1.5" strokeLinecap="round" />
    </g>

    {/* Friend pin C */}
    <g className="empty-drift-dot-a" style={{ animationDelay: '1.2s' }}>
      <circle
        cx="128"
        cy="194"
        r="13"
        fill="var(--bg-surface)"
        stroke="var(--accent-olive)"
        strokeWidth="1.6"
      />
      <circle cx="128" cy="190" r="3.2" fill="var(--accent-olive)" />
      <path d="M122 199 Q128 194 134 199" stroke="var(--accent-olive)" strokeWidth="1.5" strokeLinecap="round" />
    </g>

    {/* Small compass rose corner stamp */}
    <g transform="translate(332, 38)" opacity="0.65">
      <circle cx="0" cy="0" r="10" stroke="var(--text-muted)" strokeWidth="1" fill="var(--bg-surface)" />
      <path d="M0 -7 L2.2 0 L0 7 L-2.2 0 Z" fill="var(--accent-terracotta)" />
      <path d="M-7 0 L0 -2.2 L7 0 L0 2.2 Z" fill="var(--text-muted)" opacity="0.5" />
    </g>
  </svg>
);

/**
 * Bold inline SVG artwork for the 6 mood tiles.
 */
export const MoodTileArtwork = ({ moodKey, className = 'w-12 h-12' }) => {
  switch (moodKey) {
    case 'cafe':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M12 21 H31 V31 C31 35.4 27.4 39 23 39 H20 C15.6 39 12 35.4 12 31 V21 Z" fill="var(--bg-surface)" stroke="var(--accent-terracotta)" strokeWidth="1.8" />
          <path d="M31 24 H34.5 C36.7 24 38.5 25.8 38.5 28 C38.5 30.2 36.7 32 34.5 32 H31" stroke="var(--accent-terracotta)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 15 C18 12.5 20 12 20 10" stroke="var(--accent-terracotta)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M24.5 16 C24.5 13.5 26.5 13 26.5 11" stroke="var(--accent-terracotta)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'food':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="13" fill="var(--bg-surface)" stroke="var(--accent-terracotta)" strokeWidth="1.8" />
          <circle cx="24" cy="25" r="7" stroke="var(--accent-terracotta-border)" strokeWidth="1.4" />
          <path d="M20 16 V34 M28 16 C30.5 18 30.5 23 28 25 V34" stroke="var(--accent-terracotta)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'walk':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="var(--bg-surface)" stroke="var(--accent-olive-border)" strokeWidth="1.4" />
          <path d="M14 33 Q22 18 28 24 T35 14" stroke="var(--accent-olive)" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 2.5" />
          <circle cx="14" cy="33" r="3" fill="var(--accent-olive)" />
          <circle cx="35" cy="14" r="3.5" fill="var(--accent-terracotta)" />
        </svg>
      );
    case 'study':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M10 15 H22 C23.1 15 24 15.9 24 17 V35 C24 33.9 23.1 33 22 33 H10 V15 Z" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M38 15 H26 C24.9 15 24 15.9 24 17 V35 C24 33.9 24.9 33 26 33 H38 V15 Z" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 21 H20 M14 26 H19 M28 21 H34 M28 26 H33" stroke="var(--accent-olive)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'games':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="11" y="13" width="26" height="26" rx="7" fill="var(--bg-surface)" stroke="var(--accent-terracotta)" strokeWidth="1.8" transform="rotate(-6 24 26)" />
          <circle cx="19" cy="21" r="2.2" fill="var(--accent-terracotta)" />
          <circle cx="29" cy="30" r="2.2" fill="var(--accent-terracotta)" />
          <circle cx="24" cy="25.5" r="2.2" fill="var(--accent-olive)" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.8" />
          <path d="M24 13 L27.5 24 L24 35 L20.5 24 Z" fill="var(--accent-terracotta)" />
          <path d="M13 24 L24 20.5 L35 24 L24 27.5 Z" fill="var(--accent-olive)" opacity="0.55" />
        </svg>
      );
  }
};

/**
 * Category-aware place visual with fixed aspect ratio, lazy loading,
 * warm tint overlay for photos, and inline SVG fallback when no local asset exists.
 */
export const PlaceCategoryVisual = ({ category, name, className = 'aspect-[16/10]' }) => {
  const entry = getPlaceImageEntry(category);

  if (entry.src) {
    return (
      <div className={`relative w-full ${className} overflow-hidden bg-surface-alt`}>
        <img
          src={entry.src}
          alt={name ? `${name} — ${entry.alt}` : entry.alt}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        {/* Subtle warm tint overlay so mixed photography harmonizes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(247,244,239,0.06) 0%, rgba(31,29,26,0.18) 100%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${className} overflow-hidden flex items-center justify-center`}
      style={{ backgroundColor: entry.bgVar }}
      role="img"
      aria-label={name ? `${name} (${entry.label})` : entry.alt}
    >
      <svg
        viewBox="0 0 240 150"
        fill="none"
        className="w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M-10 118 Q60 80 120 106 T250 92 V160 H-10 Z"
          fill="var(--bg-raised)"
          opacity="0.55"
        />
        <path
          d="M24 52 Q96 24 162 60 T228 40"
          stroke={entry.accentVar}
          strokeWidth="1.4"
          strokeDasharray="4 4"
          opacity="0.65"
        />
        <circle
          cx="120"
          cy="72"
          r="26"
          fill="var(--bg-raised)"
          stroke={entry.accentVar}
          strokeWidth="1.6"
        />
        <circle
          cx="120"
          cy="72"
          r="9"
          fill={entry.accentVar}
          opacity="0.22"
        />
        <circle cx="120" cy="72" r="4.5" fill={entry.accentVar} />
        <circle cx="62" cy="48" r="3" fill="var(--stroke-sand)" opacity="0.7" />
        <circle cx="182" cy="96" r="3.5" fill="var(--stroke-sand)" opacity="0.55" />
      </svg>
      <span className="absolute bottom-2.5 left-3 badge-neutral text-[10px]">
        {entry.label}
      </span>
    </div>
  );
};

/**
 * Simple illustrated step icons for the "How it works" strip.
 */
export const HowItWorksStepIcon = ({ step }) => {
  if (step === 1) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10" aria-hidden="true">
        <rect x="6" y="8" width="28" height="24" rx="7" fill="var(--accent-terracotta-soft)" stroke="var(--accent-terracotta)" strokeWidth="1.5" />
        <path d="M16 15 L14 25 M24 15 L22 25 M12.5 18.5 H26.5 M11.5 22.5 H25.5" stroke="var(--accent-terracotta)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10" aria-hidden="true">
        <circle cx="20" cy="20" r="14" fill="var(--accent-olive-soft)" stroke="var(--accent-olive)" strokeWidth="1.5" />
        <path d="M14 20.5 L18 24.5 L26.5 16" stroke="var(--accent-olive)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10" aria-hidden="true">
      <rect x="6" y="6" width="28" height="28" rx="14" fill="var(--accent-terracotta-soft)" stroke="var(--accent-terracotta)" strokeWidth="1.5" />
      <path d="M13 24 Q20 14 27 18" stroke="var(--accent-terracotta)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2.5 2" />
      <circle cx="27" cy="18" r="3" fill="var(--accent-terracotta)" />
    </svg>
  );
};
