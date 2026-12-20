import { useState } from 'react';
import {
  MapPin,
  Heart,
  Navigation,
  X,
  Clock,
  Footprints,
  Bike,
  Car,
  Compass,
  Coffee,
  Utensils,
  Trees,
  Waves,
  Landmark,
  BookOpen,
  Music,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { placeService } from '../../services/placeService';
import EditorialMapSnippet from '../common/EditorialMapSnippet';

const CategoryIcon = ({ category, size = 14 }) => {
  const props = { size, strokeWidth: 1.5 };
  switch (category) {
    case 'Cafe':
    case 'Bakery':
      return <Coffee {...props} />;
    case 'Restaurant':
    case 'Fast Food':
    case 'Food Cart':
    case 'Food Truck':
    case 'Food Court':
    case 'Bar & Lounge':
    case 'Pub & Club':
      return <Utensils {...props} />;
    case 'Park':
    case 'Forest Trail':
      return <Trees {...props} />;
    case 'Beach':
    case 'Lake / Water':
      return <Waves {...props} />;
    case 'Museum & Gallery':
      return <Landmark {...props} />;
    case 'Library':
    case 'Study Space':
      return <BookOpen {...props} />;
    case 'Concert & Live Event':
      return <Music {...props} />;
    case 'Shopping Mall':
      return <ShoppingBag {...props} />;
    default:
      return <Compass {...props} />;
  }
};

const PlaceCard = ({ place, onSave, isSaved = false }) => {
  const { isAuthenticated } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(isSaved);
  const [detailOpen, setDetailOpen] = useState(false);

  // Handle fallback travel times
  const travelTimes =
    place.travelTimes ||
    (() => {
      if (!place.distance) return null;
      const dist = place.distance * 1.3;
      const walkTime = Math.max(1, Math.round((dist / 4.5) * 60));
      const bikeTime = Math.max(1, Math.round((dist / 15) * 60));
      const driveTime = Math.max(1, Math.round((dist / 35) * 60));
      let recommended = 'driving';
      let recommendedTime = driveTime;
      if (walkTime <= 15) {
        recommended = 'walking';
        recommendedTime = walkTime;
      } else if (bikeTime <= 15) {
        recommended = 'bicycling';
        recommendedTime = bikeTime;
      }
      return {
        walking: walkTime,
        bicycling: bikeTime,
        driving: driveTime,
        recommended,
        recommendedTime,
      };
    })();

  const handleSave = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Log in to save places');
      return;
    }
    if (saved) return;

    setSaving(true);
    try {
      await placeService.savePlace({
        name: place.name,
        category: place.category,
        lat: place.lat,
        lng: place.lng,
        osmId: place.osmId,
        address: place.address,
      });
      setSaved(true);
      toast.success(`${place.name} saved!`);
      if (onSave) onSave(place);
    } catch (error) {
      if (error.response?.status === 400) {
        setSaved(true);
      } else {
        toast.error('Could not save place. Try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  const defaultDesc = 'A spot worth checking out when your crew wants to get out of the group chat.';

  const recommendedLabel = {
    walking: 'Walking',
    bicycling: 'Cycling',
    driving: 'Driving',
  };

  const budgetLabels = {
    cheap: 'Inexpensive ($)',
    moderate: 'Moderate ($$)',
    expensive: 'Elevated ($$$)',
  };

  return (
    <>
      {/* ── Place Card Item ── */}
      <div
        onClick={() => setDetailOpen(true)}
        className="editorial-card-hover overflow-hidden group cursor-pointer flex flex-col justify-between"
      >
        {/* Editorial map snippet / clean fallback instead of stock photography */}
        <EditorialMapSnippet
          lat={place.lat}
          lng={place.lng}
          label={place.name}
          address={place.address}
          mapsUrl={mapsUrl}
          heightClass="h-28"
          compact
        />

        <div className="p-4 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="badge-neutral inline-flex items-center gap-1">
                <CategoryIcon category={place.category} size={11} />
                {place.category}
              </span>

              {/* Favorite button */}
              <button
                onClick={handleSave}
                disabled={saving || saved}
                aria-label={saved ? 'Saved place' : 'Save place'}
                className={`flex-shrink-0 w-7 h-7 rounded-sm border flex items-center justify-center transition-colors ${
                  saved
                    ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                    : 'bg-surface border-hairline text-ink-muted hover:border-terracotta-border hover:text-terracotta'
                }`}
              >
                <Heart size={13} strokeWidth={1.5} className={saved ? 'fill-current' : ''} />
              </button>
            </div>

            <h3 className="font-serif font-semibold text-ink text-lg leading-snug line-clamp-1 mb-1">
              {place.name}
            </h3>

            <p className="text-ink-secondary text-xs truncate mb-3">
              {place.distance} km away
              {place.budget ? ` · ${budgetLabels[place.budget] || place.budget}` : ''}
              {place.address ? ` · ${place.address}` : ''}
            </p>

            {travelTimes && (
              <div className="badge-olive inline-flex items-center gap-1.5 mb-4">
                <Clock size={11} strokeWidth={1.5} />
                <span>
                  Best route: {recommendedLabel[travelTimes.recommended]} ({travelTimes.recommendedTime}m)
                </span>
              </div>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setDetailOpen(true);
            }}
            className="btn-secondary w-full py-2 text-xs"
          >
            View Notes &amp; Route
          </button>
        </div>
      </div>

      {/* ── Details Modal Overlay ── */}
      {detailOpen && (
        <div className="modal-backdrop">
          <div className="editorial-card w-full max-w-md overflow-hidden relative animate-fade-in">
            {/* Close Button */}
            <button
              onClick={() => setDetailOpen(false)}
              aria-label="Close place details"
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-sm bg-surface/95 text-ink-secondary hover:text-ink flex items-center justify-center border border-hairline transition-colors"
            >
              <X size={16} strokeWidth={1.5} />
            </button>

            <EditorialMapSnippet
              lat={place.lat}
              lng={place.lng}
              label={place.name}
              address={place.address}
              mapsUrl={mapsUrl}
              heightClass="h-44"
              compact
            />

            {/* Content Details */}
            <div className="p-6 space-y-4">
              <div>
                <span className="badge-neutral inline-flex items-center gap-1 mb-2">
                  <CategoryIcon category={place.category} size={11} />
                  {place.category}
                </span>
                <h2 className="font-serif font-semibold text-2xl text-ink leading-snug">
                  {place.name}
                </h2>
              </div>

              <p className="text-ink-secondary text-sm leading-relaxed">
                {place.description || defaultDesc}
              </p>

              {/* Address details */}
              <div className="editorial-card-alt p-3.5 flex items-start gap-2.5 text-sm">
                <MapPin className="text-terracotta mt-0.5 flex-shrink-0" size={15} strokeWidth={1.5} />
                <div>
                  <p className="font-medium text-ink text-xs">{place.distance} km away</p>
                  <p className="text-xs text-ink-secondary leading-snug mt-0.5">
                    {place.address || 'Address details not available'}
                  </p>
                </div>
              </div>

              {place.budget && (
                <div className="flex items-center justify-between text-xs border-y border-hairline py-2.5">
                  <span className="editorial-kicker">Typical Spend</span>
                  <span className="text-ink font-medium">
                    {budgetLabels[place.budget] || place.budget}
                  </span>
                </div>
              )}

              {/* Travel Times estimates */}
              {travelTimes && (
                <div className="editorial-card-alt p-4 space-y-3">
                  <span className="editorial-kicker flex items-center gap-1.5">
                    <Clock size={11} strokeWidth={1.5} className="text-terracotta" />
                    Estimated Travel Time
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div
                      className={`p-2.5 rounded-sm border ${
                        travelTimes.recommended === 'walking'
                          ? 'bg-olive-soft border-olive-border text-olive'
                          : 'bg-surface border-hairline text-ink-secondary'
                      }`}
                    >
                      <Footprints size={14} strokeWidth={1.5} className="mx-auto mb-1" />
                      <span className="block font-semibold">{travelTimes.walking}m</span>
                      <span className="text-[10px]">Walk</span>
                    </div>
                    <div
                      className={`p-2.5 rounded-sm border ${
                        travelTimes.recommended === 'bicycling'
                          ? 'bg-olive-soft border-olive-border text-olive'
                          : 'bg-surface border-hairline text-ink-secondary'
                      }`}
                    >
                      <Bike size={14} strokeWidth={1.5} className="mx-auto mb-1" />
                      <span className="block font-semibold">{travelTimes.bicycling}m</span>
                      <span className="text-[10px]">Cycle</span>
                    </div>
                    <div
                      className={`p-2.5 rounded-sm border ${
                        travelTimes.recommended === 'driving'
                          ? 'bg-olive-soft border-olive-border text-olive'
                          : 'bg-surface border-hairline text-ink-secondary'
                      }`}
                    >
                      <Car size={14} strokeWidth={1.5} className="mx-auto mb-1" />
                      <span className="block font-semibold">{travelTimes.driving}m</span>
                      <span className="text-[10px]">Drive</span>
                    </div>
                  </div>
                  <div className="text-xs text-olive bg-olive-soft px-3 py-2 rounded-sm border border-olive-border flex items-center justify-center gap-1.5">
                    <Sparkles size={12} strokeWidth={1.5} />
                    <span>
                      Fastest option: {recommendedLabel[travelTimes.recommended]}
                    </span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSave}
                  disabled={saving || saved}
                  className={`flex-1 py-2.5 text-xs ${
                    saved ? 'btn-olive opacity-90' : 'btn-secondary'
                  }`}
                >
                  <Heart size={14} strokeWidth={1.5} className={saved ? 'fill-current' : ''} />
                  {saved ? 'Saved' : 'Save Spot'}
                </button>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex-1 py-2.5 text-xs"
                >
                  <Navigation size={14} strokeWidth={1.5} />
                  Directions
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PlaceCard;
