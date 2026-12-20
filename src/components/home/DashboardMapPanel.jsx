import { Link } from 'react-router-dom';
import { MapPin, Navigation } from 'lucide-react';

// Default city center (Mumbai) used only when no pins or user GPS exist
const DEFAULT_CITY = {
  label: 'Mumbai',
  lat: 19.076,
  lng: 72.8777,
};

// Convert lat/lng to Web Mercator pixel ratios inside a bounding box
const projectToBbox = (lat, lng, bbox) => {
  const latToY = (l) => {
    const rad = (Math.max(-85, Math.min(85, l)) * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  };
  const xRatio = (lng - bbox.minLng) / (bbox.maxLng - bbox.minLng || 1);
  const minY = latToY(bbox.minLat);
  const maxY = latToY(bbox.maxLat);
  const yRatio = (maxY - latToY(lat)) / (maxY - minY || 1);
  return {
    x: Math.max(10, Math.min(90, xRatio * 100)),
    y: Math.max(14, Math.min(86, yRatio * 100)),
  };
};

// Compute Haversine distance in km between two coordinate pairs
const distanceKm = (a, b) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/**
 * Compact Warm Editorial map panel for the Home dashboard.
 * Priority: outing pins -> saved place pins -> nearby places pins -> default city map.
 */
const DashboardMapPanel = ({
  plans = [],
  savedPlaces = [],
  nearbyPlaces = [],
  userLocation = { lat: null, lng: null },
  geoLoading = false,
  geoError = null,
  onRequestLocation,
  loading = false,
}) => {
  const planPins = plans
    .map((p) => {
      const lat = p.lat != null && p.lat !== '' ? Number(p.lat) : null;
      const lng = p.lng != null && p.lng !== '' ? Number(p.lng) : null;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        return null;
      }
      return {
        id: `plan-${p._id}`,
        kind: 'outing',
        label: p.placeName,
        lat,
        lng,
        mapsLink:
          p.mapsLink || `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
      };
    })
    .filter(Boolean);

  const savedPins =
    planPins.length === 0
      ? savedPlaces
          .map((s) => {
            const lat = s.lat != null && s.lat !== '' ? Number(s.lat) : null;
            const lng = s.lng != null && s.lng !== '' ? Number(s.lng) : null;
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
              return null;
            }
            return {
              id: `saved-${s._id}`,
              kind: 'saved',
              label: s.name,
              lat,
              lng,
              mapsLink: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
            };
          })
          .filter(Boolean)
      : [];

  const nearbyPins =
    planPins.length === 0 && savedPins.length === 0
      ? nearbyPlaces
          .map((n, i) => {
            const lat = n.lat != null && n.lat !== '' ? Number(n.lat) : null;
            const lng = n.lng != null && n.lng !== '' ? Number(n.lng) : null;
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
              return null;
            }
            return {
              id: `nearby-${n.osmId || i}`,
              kind: 'nearby',
              label: n.name,
              lat,
              lng,
              mapsLink: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
            };
          })
          .filter(Boolean)
      : [];

  const sourceKind =
    planPins.length > 0
      ? 'outing'
      : savedPins.length > 0
      ? 'saved'
      : nearbyPins.length > 0
      ? 'nearby'
      : 'default';

  const pins = (
    sourceKind === 'outing'
      ? planPins
      : sourceKind === 'saved'
      ? savedPins
      : nearbyPins
  ).slice(0, 5);

  const hasUserLoc =
    Number.isFinite(userLocation?.lat) &&
    Number.isFinite(userLocation?.lng) &&
    (userLocation.lat !== 0 || userLocation.lng !== 0);

  const centerFallback = hasUserLoc ? userLocation : DEFAULT_CITY;

  const buildBbox = () => {
    const lats = pins.map((p) => p.lat);
    const lngs = pins.map((p) => p.lng);
    if (lats.length === 0) {
      return {
        minLat: centerFallback.lat - 0.018,
        maxLat: centerFallback.lat + 0.018,
        minLng: centerFallback.lng - 0.024,
        maxLng: centerFallback.lng + 0.024,
      };
    }
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latPad = Math.max(0.008, (maxLat - minLat) * 0.4);
    const lngPad = Math.max(0.012, (maxLng - minLng) * 0.4);
    return {
      minLat: minLat - latPad,
      maxLat: maxLat + latPad,
      minLng: minLng - lngPad,
      maxLng: maxLng + lngPad,
    };
  };

  const bbox = buildBbox();
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox.minLng}%2C${bbox.minLat}%2C${bbox.maxLng}%2C${bbox.maxLat}&layer=mapnik`;

  const projectedPins = pins.map((pin) => ({
    ...pin,
    ...projectToBbox(pin.lat, pin.lng, bbox),
  }));

  let spanKm = null;
  if (pins.length >= 2) {
    let maxD = 0;
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        maxD = Math.max(maxD, distanceKm(pins[i], pins[j]));
      }
    }
    spanKm = maxD > 0 ? maxD : null;
  }

  const footerLabel = (() => {
    if (sourceKind === 'outing') {
      const span =
        spanKm != null
          ? ` · ${spanKm < 1 ? `${Math.round(spanKm * 1000)} m` : `${spanKm.toFixed(1)} km`}`
          : '';
      return `${planPins.length} outing pin${planPins.length === 1 ? '' : 's'}${span}`;
    }
    if (sourceKind === 'saved') {
      return `${savedPins.length} saved pin${savedPins.length === 1 ? '' : 's'}`;
    }
    if (sourceKind === 'nearby') {
      return `${pins.length} nearby · ${hasUserLoc ? 'Your area' : DEFAULT_CITY.label}`;
    }
    return hasUserLoc ? 'Showing your area' : `Showing ${DEFAULT_CITY.label}`;
  })();

  const routePoints =
    sourceKind === 'outing' && projectedPins.length >= 2
      ? projectedPins.map((p) => `${p.x},${p.y}`).join(' ')
      : null;

  const primaryProjected = projectedPins[0];

  return (
    <section className="editorial-card p-5 rounded-[16px] flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-hairline-soft">
        <div className="min-w-0">
          <span className="editorial-kicker block">Map View</span>
          <h2 className="font-serif font-semibold text-lg text-ink leading-snug">
            {sourceKind === 'outing'
              ? 'Pinned Outings'
              : sourceKind === 'saved'
              ? 'Saved Spots Map'
              : 'Nearby Map'}
          </h2>
        </div>
        <Link
          to="/explore"
          className="text-xs font-medium text-terracotta hover:underline flex-shrink-0 whitespace-nowrap"
        >
          Open map
        </Link>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-2">
          <div className="flex-1 min-h-[180px] skeleton rounded-[12px] w-full" />
          <div className="h-4 skeleton rounded-full w-1/2" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-2.5 content-fade-in">
          {/* Map fills remaining panel height */}
          <div className="relative flex-1 min-h-[185px] w-full rounded-[12px] overflow-hidden border border-hairline-soft bg-surface-alt">
            <iframe
              title="Nearby and pinned spots map"
              src={osmUrl}
              className="w-full h-full min-h-[185px] border-0 editorial-map pointer-events-none"
              loading="lazy"
            />

            {routePoints && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polyline
                  points={routePoints}
                  fill="none"
                  stroke="var(--accent-terracotta)"
                  strokeWidth="1.5"
                  className="route-draw-once"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}

            {primaryProjected && (
              <span
                aria-hidden="true"
                style={{ left: `${primaryProjected.x}%`, top: `${primaryProjected.y}%` }}
                className="absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-olive pointer-events-none radius-pulse-ring"
              />
            )}

            {projectedPins.map((pin, idx) => {
              const isTerracotta = pin.kind === 'outing' || (pin.kind === 'nearby' && idx === 0);
              const showLabel = idx < 2;
              return (
                <a
                  key={pin.id}
                  href={pin.mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${pin.label} in Google Maps`}
                  style={{
                    left: `${pin.x}%`,
                    top: `${pin.y}%`,
                    '--pin-index': idx,
                  }}
                  className="absolute group flex flex-col items-center focus:outline-none pin-drop-in"
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border-2 border-surface shadow-warm-sm transition-transform group-hover:scale-110 ${
                      isTerracotta
                        ? 'bg-terracotta text-onaccent'
                        : 'bg-olive text-onaccent'
                    }`}
                  >
                    <MapPin size={12} strokeWidth={1.75} />
                  </span>
                  {showLabel && (
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-surface/95 border border-hairline-soft text-[10px] font-medium text-ink whitespace-nowrap max-w-[116px] truncate shadow-warm-sm">
                      {pin.label}
                    </span>
                  )}
                </a>
              );
            })}

            {pins.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="relative flex items-center justify-center">
                  <span className="absolute w-7 h-7 rounded-full border border-olive radius-pulse-ring" />
                  <span className="w-3.5 h-3.5 rounded-full bg-olive border-2 border-surface shadow-warm-sm" />
                </span>
              </div>
            )}
          </div>

          {/* Single slim footer line (no divider, no cluttered coordinates) */}
          <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary min-h-[28px]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  sourceKind === 'outing' ? 'bg-terracotta' : 'bg-olive'
                }`}
              />
              <span className="truncate">{footerLabel}</span>
            </span>

            {!hasUserLoc && onRequestLocation ? (
              <button
                type="button"
                onClick={onRequestLocation}
                disabled={geoLoading}
                className="text-olive font-medium hover:underline inline-flex items-center gap-1 flex-shrink-0 cursor-pointer min-h-[44px] md:min-h-[28px]"
              >
                <Navigation size={11} strokeWidth={1.6} />
                {geoLoading ? 'Locating…' : 'Use my location'}
              </button>
            ) : (
              <Link
                to="/explore"
                className="text-terracotta font-medium hover:underline flex-shrink-0"
              >
                Explore
              </Link>
            )}
          </div>

          {geoError && <p className="text-[11px] text-terracotta">{geoError}</p>}
        </div>
      )}
    </section>
  );
};

export default DashboardMapPanel;
