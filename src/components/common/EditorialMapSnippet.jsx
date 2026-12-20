import { MapPin, ExternalLink } from 'lucide-react';

/**
 * Muted warm-toned editorial map snippet using OpenStreetMap embed
 * with a custom terracotta/olive pin overlay and graceful typographic fallback.
 */
const EditorialMapSnippet = ({
  lat,
  lng,
  label,
  address,
  mapsUrl,
  heightClass = 'h-40',
  compact = false,
}) => {
  const latNum = lat != null && lat !== '' ? Number(lat) : null;
  const lngNum = lng != null && lng !== '' ? Number(lng) : null;
  const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum) && (latNum !== 0 || lngNum !== 0);

  const osmUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lngNum - 0.006}%2C${latNum - 0.004}%2C${lngNum + 0.006}%2C${latNum + 0.004}&layer=mapnik&marker=${latNum}%2C${lngNum}`
    : null;

  const resolvedMapsUrl =
    mapsUrl ||
    (hasCoords
      ? `https://www.google.com/maps/dir/?api=1&destination=${latNum},${lngNum}`
      : label || address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || label)}`
        : null);

  return (
    <div className="editorial-card overflow-hidden">
      {osmUrl ? (
        <div className={`relative w-full ${heightClass} bg-surface-alt overflow-hidden border-b border-hairline`}>
          <iframe
            title={`Map for ${label || 'location'}`}
            src={osmUrl}
            className="w-full h-full border-0 editorial-map pointer-events-none"
            loading="lazy"
          />
          {/* Custom warm pin stamp at center */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-7 h-7 rounded-full bg-terracotta text-onaccent flex items-center justify-center border-2 border-surface shadow-sm">
              <MapPin size={14} strokeWidth={1.75} />
            </div>
          </div>
          {hasCoords && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-surface/95 border border-hairline text-[10px] font-mono text-ink-secondary">
              {latNum.toFixed(4)}, {lngNum.toFixed(4)}
            </span>
          )}
        </div>
      ) : (
        <div className={`relative w-full ${compact ? 'h-20' : 'h-28'} bg-surface-alt border-b border-hairline flex items-center justify-between px-4 overflow-hidden`}>
          {/* Subtle cartographic grid lines */}
          <svg className="absolute inset-0 w-full h-full opacity-35 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="editorial-map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--border-strong)" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#editorial-map-grid)" />
          </svg>
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-terracotta-soft border border-terracotta-border text-terracotta flex items-center justify-center flex-shrink-0">
              <MapPin size={15} strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="editorial-kicker">Location Pin</p>
              <p className="text-xs font-medium text-ink truncate">{label || address || 'Meeting Spot'}</p>
            </div>
          </div>
        </div>
      )}

      {(label || address || resolvedMapsUrl) && (
        <div className="px-3 py-2.5 bg-surface flex items-center justify-between gap-3">
          <div className="min-w-0">
            {label && <p className="text-xs font-semibold text-ink truncate">{label}</p>}
            {address && <p className="text-[11px] text-ink-muted truncate">{address}</p>}
          </div>
          {resolvedMapsUrl && (
            <a
              href={resolvedMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary !py-1.5 !px-2.5 text-[11px] font-semibold inline-flex items-center gap-1 flex-shrink-0 text-terracotta border-terracotta-border hover:bg-terracotta-soft"
            >
              Directions <ExternalLink size={11} strokeWidth={1.5} />
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default EditorialMapSnippet;
