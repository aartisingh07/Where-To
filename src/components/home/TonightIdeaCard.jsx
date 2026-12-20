import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Navigation, Hash, MapPin, Sparkles } from 'lucide-react';
import { PlaceCategoryVisual } from './HomeIllustrations';

const STARTER_IDEAS = [
  {
    id: 'starter-cafe',
    name: 'Neighborhood cafe hop',
    category: 'Cafe',
    distance: null,
    reason: 'Pick two cozy spots and vote on the first stop.',
    isTemplate: true,
    roomName: 'Cafe Hop with Friends',
    roomPurpose: 'Pick our favorite nearby coffee spot together',
  },
  {
    id: 'starter-walk',
    name: 'Golden-hour park walk',
    category: 'Park',
    distance: null,
    reason: 'Easy catch-up plan — grab chai along the path.',
    isTemplate: true,
    roomName: 'Weekend Walk & Chai',
    roomPurpose: 'Decide on a chill park route for everyone',
  },
  {
    id: 'starter-dinner',
    name: 'Dinner decision room',
    category: 'Restaurant',
    distance: null,
    reason: 'End the "where to eat?" thread in 30 seconds.',
    isTemplate: true,
    roomName: 'Dinner Decision',
    roomPurpose: 'Vote on tonight’s dinner spot',
  },
  {
    id: 'starter-view',
    name: 'Sunset viewpoint hangout',
    category: 'Viewpoint',
    distance: null,
    reason: 'Find a scenic overlook halfway for the squad.',
    isTemplate: true,
    roomName: 'Sunset Spot Vote',
    roomPurpose: 'Pick a scenic overlook before golden hour',
  },
];

const getReasonForPlace = (place, hour) => {
  const cat = String(place.category || '').toLowerCase();
  if (cat.includes('cafe') || cat.includes('bakery')) {
    return hour < 12
      ? 'Calm morning pick for coffee and a catch-up.'
      : 'Easy pick for an afternoon coffee break.';
  }
  if (cat.includes('park') || cat.includes('lake') || cat.includes('beach')) {
    return 'Great when you want fresh air without a big plan.';
  }
  if (cat.includes('restaurant') || cat.includes('food')) {
    return hour >= 18
      ? 'Solid dinner contender close to everyone.'
      : 'Casual spot to split a meal together.';
  }
  if (cat.includes('view')) {
    return 'Best timed for late afternoon or sunset.';
  }
  return 'Ready to put on a quick 30-second squad vote.';
};

/**
 * Compact "Tonight's Idea" card:
 * - Desktop (>=1100px): vertical card with ~100px top visual strip
 * - Tablet/Mobile (<1100px): slim horizontal card with 96px left visual
 */
const TonightIdeaCard = ({
  nearbyPlaces = [],
  hasLocation = false,
  geoLoading = false,
  geoError = null,
  onRequestLocation,
  loading = false,
}) => {
  const [ideaIndex, setIdeaIndex] = useState(0);
  const hour = new Date().getHours();
  const kickerLabel =
    hour < 12 ? "Morning idea" : hour < 17 ? "Afternoon idea" : "Tonight's idea";

  const ideas =
    nearbyPlaces.length > 0
      ? nearbyPlaces.slice(0, 6).map((p) => ({
          id: p.osmId || p.name,
          name: p.name,
          category: p.category || 'Place',
          distance: p.distance != null ? Number(p.distance) : null,
          reason: getReasonForPlace(p, hour),
          isTemplate: false,
          roomName: p.name,
          roomPurpose: p.address ? `Meet at ${p.address}` : `Plan a visit to ${p.name}`,
        }))
      : STARTER_IDEAS;

  const currentIdea = ideas[ideaIndex % ideas.length];
  const createRoomUrl = `/create-room?name=${encodeURIComponent(
    currentIdea.roomName
  )}&purpose=${encodeURIComponent(currentIdea.roomPurpose)}`;

  const handleNextIdea = () => {
    setIdeaIndex((prev) => (prev + 1) % ideas.length);
  };

  return (
    <section className="editorial-raised overflow-hidden h-full flex flex-row min-[1100px]:flex-col rounded-[16px]">
      {/* Visual strip: 96px left on mobile/tablet, ~100px top on desktop */}
      <div className="w-24 sm:w-28 min-[1100px]:w-full h-auto min-[1100px]:h-[100px] flex-shrink-0 relative bg-surface">
        {loading ? (
          <div className="w-full h-full min-h-[100px] skeleton rounded-none" />
        ) : (
          <div key={currentIdea.id} className="content-fade-in h-full">
            <PlaceCategoryVisual
              category={currentIdea.category}
              name={currentIdea.name}
              className="h-full min-h-[100px] min-[1100px]:h-[100px]"
            />
          </div>
        )}
      </div>

      {/* Compact body */}
      <div className="flex-1 p-4 flex flex-col gap-3 min-w-0">
        {loading ? (
          <div className="space-y-2">
            <div className="h-3 w-24 skeleton rounded-full" />
            <div className="h-5 w-3/4 skeleton rounded-full" />
            <div className="h-4 w-full skeleton rounded-full" />
          </div>
        ) : (
          <>
            <div key={currentIdea.id} className="content-fade-in space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="editorial-kicker inline-flex items-center gap-1 text-terracotta">
                  <Sparkles size={11} strokeWidth={1.6} />
                  {kickerLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="badge-neutral !py-0.5 !px-2 text-[11px]">
                    {currentIdea.category}
                  </span>
                  {currentIdea.distance != null && (
                    <span className="badge-olive !py-0.5 !px-2 text-[11px] inline-flex items-center gap-0.5">
                      <MapPin size={10} strokeWidth={1.6} />
                      {currentIdea.distance.toFixed(1)} km
                    </span>
                  )}
                </div>
              </div>

              <h2 className="font-serif font-semibold text-lg text-ink leading-snug truncate">
                {currentIdea.name}
              </h2>

              <p className="text-sm text-ink-secondary leading-snug line-clamp-1">
                {currentIdea.reason}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={createRoomUrl}
                className="btn-primary text-xs inline-flex items-center gap-1.5 !px-3.5 !py-2 min-h-[44px] min-[1100px]:min-h-[36px]"
              >
                <Hash size={13} strokeWidth={1.6} />
                Start a room
              </Link>

              <button
                type="button"
                onClick={handleNextIdea}
                className="btn-secondary text-xs inline-flex items-center gap-1 !px-3 !py-2 min-h-[44px] min-[1100px]:min-h-[36px]"
              >
                <RefreshCw size={12} strokeWidth={1.5} />
                Another idea
              </button>

              {!hasLocation && onRequestLocation && (
                <button
                  type="button"
                  onClick={onRequestLocation}
                  disabled={geoLoading}
                  className="btn-ghost text-xs inline-flex items-center gap-1 !px-2 !py-1.5 text-olive min-h-[44px] min-[1100px]:min-h-[36px]"
                >
                  <Navigation size={12} strokeWidth={1.5} />
                  {geoLoading ? 'Locating…' : 'Use location'}
                </button>
              )}
            </div>

            {geoError && (
              <p className="text-xs text-terracotta">{geoError}</p>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default TonightIdeaCard;
