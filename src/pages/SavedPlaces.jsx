import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeService } from '../services/placeService';
import { MapPin, Navigation, Trash2, Compass } from 'lucide-react';
import { toast } from 'react-toastify';
import EditorialMapSnippet from '../components/common/EditorialMapSnippet';

const SavedPlaces = () => {
  const navigate = useNavigate();
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSavedPlaces = async () => {
    try {
      setLoading(true);
      const places = await placeService.getSavedPlaces();
      setSavedPlaces(places || []);
    } catch (err) {
      console.error('Failed to load saved places:', err);
      toast.error('Failed to load saved places');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedPlaces();
  }, []);

  const handleDeletePlace = async (id) => {
    if (!window.confirm('Are you sure you want to remove this saved place?')) return;
    try {
      await placeService.deleteSavedPlace(id);
      setSavedPlaces((prev) => prev.filter((p) => p._id !== id));
      toast.success('Place removed');
    } catch {
      toast.error('Could not remove place');
    }
  };

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-16 px-4 sm:px-6 text-left">
      <div className="max-w-4xl mx-auto">
        {/* Page Header */}
        <div className="border-b border-hairline pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-fade-in">
          <div>
            <span className="editorial-kicker block mb-1.5">Bookmark Index</span>
            <h1 className="font-serif font-semibold text-3xl sm:text-4xl text-ink">
              Saved Places
            </h1>
            <p className="text-ink-secondary text-sm mt-1">
              Spots you tucked away for the next time someone asks where to go.
            </p>
          </div>
          {savedPlaces.length > 0 && (
            <button onClick={() => navigate('/explore')} className="btn-secondary text-xs self-start">
              <Compass size={14} strokeWidth={1.5} />
              Explore More
            </button>
          )}
        </div>

        {/* Saved Places Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="editorial-card p-5 h-36 bg-surface-alt animate-pulse"
              />
            ))}
          </div>
        ) : savedPlaces.length === 0 ? (
          <div className="editorial-card p-10 sm:p-12 text-center max-w-md mx-auto animate-fade-in">
            <div className="w-12 h-12 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta mx-auto mb-4">
              <MapPin size={22} strokeWidth={1.5} />
            </div>
            <h3 className="font-serif font-semibold text-ink text-xl mb-2">
              Your shortlist is empty
            </h3>
            <p className="text-ink-secondary text-sm mb-6 leading-relaxed">
              Browse cafes, parks, and viewpoints in Explore and save your favorites here.
            </p>
            <button
              onClick={() => navigate('/explore')}
              className="btn-primary text-sm mx-auto"
            >
              <Compass size={15} strokeWidth={1.5} />
              Explore Destinations
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 animate-fade-in">
            {savedPlaces.map((place, index) => {
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
              return (
                <div
                  key={place._id}
                  className="editorial-card-hover overflow-hidden flex flex-col justify-between"
                >
                  <EditorialMapSnippet
                    lat={place.lat}
                    lng={place.lng}
                    label={place.name}
                    mapsUrl={mapsUrl}
                    heightClass="h-28"
                    compact
                  />

                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="editorial-kicker">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="badge-neutral">{place.category}</span>
                      </div>
                      <h3 className="font-serif text-ink font-semibold text-lg truncate">
                        {place.name}
                      </h3>
                      <p className="text-ink-muted text-xs mt-1 font-mono truncate">
                        {place.lat?.toFixed(4)}, {place.lng?.toFixed(4)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0 pt-1">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary w-8 h-8 p-0"
                        title="Get Directions"
                        aria-label={`Directions to ${place.name}`}
                      >
                        <Navigation size={13} strokeWidth={1.5} />
                      </a>
                      <button
                        onClick={() => handleDeletePlace(place._id)}
                        className="w-8 h-8 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta hover:bg-terracotta hover:text-onaccent transition-colors cursor-pointer"
                        title="Remove Location"
                        aria-label={`Remove ${place.name}`}
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedPlaces;
