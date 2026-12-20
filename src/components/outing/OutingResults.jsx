import {
  MapPin,
  Navigation,
  Play,
  RotateCcw,
  Coffee,
  Utensils,
  Trees,
  Waves,
  Eye,
  Landmark,
  BookOpen,
  GraduationCap,
  Croissant,
  Compass,
  ShoppingBag,
  Activity,
} from 'lucide-react';
import EditorialMapSnippet from '../common/EditorialMapSnippet';

// Preserved for outgoing proposal payloads sent over Socket.IO
const categoryEmoji = {
  Cafe: '☕',
  Restaurant: '🍽️',
  'Fast Food': '🍕',
  'Food Court': '🛒',
  Park: '🌳',
  Beach: '🌊',
  Viewpoint: '🌅',
  Attraction: '🎡',
  Library: '📚',
  'Study Space': '🎓',
  Bakery: '🥐',
  Sports: '⚽',
  'Lake / Water': '🏞️',
  Place: '📍',
};

const CategoryIcon = ({ category }) => {
  const props = { size: 15, strokeWidth: 1.5 };
  switch (category) {
    case 'Cafe':
      return <Coffee {...props} />;
    case 'Restaurant':
    case 'Fast Food':
      return <Utensils {...props} />;
    case 'Food Court':
      return <ShoppingBag {...props} />;
    case 'Park':
      return <Trees {...props} />;
    case 'Beach':
    case 'Lake / Water':
      return <Waves {...props} />;
    case 'Viewpoint':
      return <Eye {...props} />;
    case 'Attraction':
      return <Landmark {...props} />;
    case 'Library':
      return <BookOpen {...props} />;
    case 'Study Space':
      return <GraduationCap {...props} />;
    case 'Bakery':
      return <Croissant {...props} />;
    case 'Sports':
      return <Activity {...props} />;
    default:
      return <Compass {...props} />;
  }
};

const OutingResults = ({ places = [], midpoint, mood, radius, onPropose, onReset, isHost }) => {
  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto max-w-5xl mx-auto w-full animate-fade-in">
      <div className="border-b border-hairline pb-5 mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 flex-shrink-0">
        <div>
          <span className="editorial-kicker block mb-1.5">Midpoint Dispatch</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Spots in the middle
          </h2>
          <p className="text-ink-secondary text-sm mt-1 max-w-xl">
            Centered between everyone&apos;s pins. Found{' '}
            <span className="text-ink font-medium">{places.length}</span>{' '}
            {places.length === 1 ? 'place' : 'places'} for{' '}
            <span className="text-terracotta font-medium capitalize">{mood}</span> within{' '}
            <span className="font-medium text-ink">{(radius / 1000).toFixed(1)} km</span>
            {midpoint?.lat && midpoint?.lng ? (
              <span className="text-ink-muted font-mono text-xs ml-1.5">
                ({Number(midpoint.lat).toFixed(3)}, {Number(midpoint.lng).toFixed(3)})
              </span>
            ) : null}
            .
          </p>
        </div>

        {isHost && (
          <button
            onClick={onReset}
            className="btn-secondary text-xs self-start sm:self-auto whitespace-nowrap"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            Adjust Locations
          </button>
        )}
      </div>

      {places.length === 0 ? (
        <div className="editorial-card p-8 max-w-md mx-auto text-center my-8">
          <div className="w-10 h-10 rounded-md bg-surface-alt border border-hairline flex items-center justify-center text-ink-muted mx-auto mb-4">
            <MapPin size={18} strokeWidth={1.5} />
          </div>
          <h3 className="font-serif text-lg font-semibold text-ink mb-1">
            Nothing matched nearby
          </h3>
          <p className="text-ink-secondary text-sm mb-5 leading-relaxed">
            No spots popped up right around this midpoint. Try widening the radius or changing the vibe.
          </p>
          <button onClick={onReset} className="btn-secondary text-xs">
            Try Different Locations
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-8">
          {places.map((place, index) => {
            const emoji = categoryEmoji[place.category] || categoryEmoji.Place;
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
            const isLeadPick = index === 0;

            return (
              <div
                key={place.osmId}
                className={`editorial-card-hover overflow-hidden flex flex-col justify-between ${
                  isLeadPick ? 'md:col-span-2 lg:col-span-1 border-hairline-strong' : ''
                }`}
              >
                <div>
                  {/* Compact cartographic snippet — no reliance on external photos */}
                  <EditorialMapSnippet
                    lat={place.lat}
                    lng={place.lng}
                    label={place.name}
                    address={place.address}
                    mapsUrl={mapsUrl}
                    heightClass="h-32"
                    compact
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="editorial-kicker">
                        {String(index + 1).padStart(2, '0')} · {isLeadPick ? 'Closest' : 'Option'}
                      </span>
                      <span className="badge-neutral inline-flex items-center gap-1">
                        <CategoryIcon category={place.category} />
                        {place.category}
                      </span>
                    </div>

                    <h4
                      className="font-serif font-semibold text-ink text-lg leading-snug line-clamp-2 mb-1.5"
                      title={place.name}
                    >
                      {place.name}
                    </h4>

                    <div className="flex items-center gap-1.5 text-terracotta text-xs font-medium mb-2.5">
                      <MapPin size={13} strokeWidth={1.5} className="flex-shrink-0" />
                      <span>{place.distance} km from squad midpoint</span>
                    </div>

                    {place.address && (
                      <p className="text-ink-muted text-xs leading-relaxed line-clamp-2 mb-4 pt-2.5 border-t border-hairline">
                        {place.address}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 border-t border-hairline pt-3.5 mt-2">
                    <button
                      onClick={() =>
                        onPropose({
                          id: place.osmId,
                          name: place.name,
                          title: place.name,
                          emoji: emoji,
                          desc: place.address || 'Proposed meeting place',
                          link: mapsUrl,
                          type: 'outing',
                          lat: place.lat,
                          lng: place.lng,
                        })
                      }
                      className="btn-primary flex-1 py-2 text-xs"
                    >
                      <Play size={12} strokeWidth={1.5} />
                      Propose to Squad
                    </button>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary px-3 py-2 text-xs"
                      title="Open Directions in Google Maps"
                      aria-label={`Directions to ${place.name}`}
                    >
                      <Navigation size={13} strokeWidth={1.5} />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isHost && places.length > 0 && (
        <div className="text-center mt-2 pb-8 flex-shrink-0">
          <button
            onClick={onReset}
            className="btn-ghost text-xs text-ink-muted hover:text-ink"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            Reset Location Preferences
          </button>
        </div>
      )}
    </div>
  );
};

export default OutingResults;
