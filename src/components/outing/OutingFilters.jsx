import { useState, useEffect } from 'react';
import useGeolocation from '../../hooks/useGeolocation';
import { MapPin, Users, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';

const MOODS = [
  { id: 'chill', label: 'Chill' },
  { id: 'foodie', label: 'Foodie' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'romantic', label: 'Romantic' },
  { id: 'study', label: 'Study' },
];

const OutingFilters = ({ socket, roomId, isHost, submissions = [], onFindPlaces }) => {
  const { location, loading: geoLoading, error: geoError, getLocation } = useGeolocation();
  const [mood, setMood] = useState('chill');
  const [distance, setDistance] = useState(5000);
  const [submitted, setSubmitted] = useState(false);
  const [subFilters, setSubFilters] = useState({
    diet: 'any',
    foodType: 'any',
    budget: 'any',
    adventureType: 'any',
  });

  useEffect(() => {
    getLocation();
  }, []);

  const handleSubPreference = () => {
    if (!location.lat || !location.lng) {
      toast.error('Location coordinates not acquired yet. Please check permissions.');
      return;
    }

    socket?.emit('submit-outing-pref', {
      roomId,
      pref: {
        lat: location.lat,
        lng: location.lng,
        mood,
        distance,
        subFilters,
      },
    });

    setSubmitted(true);
    toast.success('Preferences shared.');
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col md:flex-row gap-6 animate-fade-in pb-8">
      {/* 1. Preference Form */}
      <div className="flex-1 editorial-card p-6">
        <div className="flex items-center gap-2 pb-3 mb-5 border-b border-hairline">
          <MapPin size={16} strokeWidth={1.5} className="text-terracotta" />
          <h3 className="font-serif font-semibold text-ink text-lg">Your Starting Spot &amp; Mood</h3>
        </div>

        <div className="space-y-5">
          {/* Coordinates */}
          <div>
            <label className="block editorial-kicker mb-2">Your Coordinates</label>
            <div className="flex items-center gap-3 bg-surface-alt rounded-[6px] p-3 border border-hairline">
              {geoLoading ? (
                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <div className="w-3.5 h-3.5 border-2 border-hairline-strong border-t-terracotta rounded-full animate-spin" />
                  <span>Finding your location...</span>
                </div>
              ) : location.lat ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-olive flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 size={14} strokeWidth={1.5} /> Location Ready
                  </span>
                  <span className="text-[11px] text-ink-muted font-mono">
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2">
                  <span className="text-xs text-terracotta">
                    {geoError || 'Location permission needed.'}
                  </span>
                  <button
                    onClick={getLocation}
                    className="text-xs font-semibold text-terracotta underline text-left cursor-pointer"
                  >
                    Grant Access
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mood */}
          <div>
            <label className="block editorial-kicker mb-2">Vibe</label>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  disabled={submitted}
                  onClick={() => setMood(m.id)}
                  className={`px-3.5 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                    mood === m.id
                      ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                      : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Filters */}
          {!submitted && mood === 'foodie' && (
            <div className="bg-surface-alt p-4 rounded-[6px] border border-hairline space-y-4">
              <p className="editorial-kicker">Foodie Preferences</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-muted text-[11px] mb-1 font-medium">Diet</label>
                  <select
                    value={subFilters.diet}
                    onChange={(e) => setSubFilters((prev) => ({ ...prev, diet: e.target.value }))}
                    className="input-field !py-1.5 text-xs cursor-pointer"
                  >
                    <option value="any">Any Food</option>
                    <option value="veg">Veg Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-muted text-[11px] mb-1 font-medium">Style</label>
                  <select
                    value={subFilters.foodType}
                    onChange={(e) => setSubFilters((prev) => ({ ...prev, foodType: e.target.value }))}
                    className="input-field !py-1.5 text-xs cursor-pointer"
                  >
                    <option value="any">All Options</option>
                    <option value="junk_food">Quick Bites</option>
                    <option value="cuisine">Sit-down Dining</option>
                    <option value="food_cart">Street Carts</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-ink-muted text-[11px] mb-1.5 font-medium">Budget</label>
                <div className="flex gap-2">
                  {[
                    { id: 'any', label: 'Any' },
                    { id: 'cheap', label: '$' },
                    { id: 'moderate', label: '$$' },
                    { id: 'expensive', label: '$$$' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSubFilters((prev) => ({ ...prev, budget: opt.id }))}
                      className={`flex-1 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                        subFilters.budget === opt.id
                          ? 'bg-olive-soft border-olive-border text-olive'
                          : 'bg-surface border-hairline text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!submitted && mood === 'adventure' && (
            <div className="bg-surface-alt p-4 rounded-[6px] border border-hairline space-y-2">
              <p className="editorial-kicker">Adventure Type</p>
              <select
                value={subFilters.adventureType}
                onChange={(e) => setSubFilters((prev) => ({ ...prev, adventureType: e.target.value }))}
                className="input-field !py-2 text-xs cursor-pointer"
              >
                <option value="any">Any Adventure</option>
                <option value="nature">Nature &amp; Forests</option>
                <option value="beach">Beaches &amp; Water</option>
                <option value="mountains">Mountain Peaks</option>
                <option value="sports">Sports &amp; Turf</option>
              </select>
            </div>
          )}

          {/* Distance Slider */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="editorial-kicker">Search Radius</span>
              <span className="text-terracotta font-mono">{(distance / 1000).toFixed(1)} km</span>
            </div>
            <input
              type="range"
              min="1000"
              max="20000"
              step="500"
              disabled={submitted}
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
              className="w-full h-1.5 bg-surface-alt rounded-sm appearance-none cursor-pointer accent-terracotta"
            />
          </div>

          <button
            onClick={handleSubPreference}
            disabled={submitted || geoLoading || !location.lat}
            className="w-full btn-primary py-2.5 text-xs"
          >
            {submitted ? 'Preferences Submitted' : 'Submit My Spot'}
          </button>
        </div>
      </div>

      {/* 2. Squad Submission Status */}
      <div className="w-full md:w-80 editorial-card p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-hairline">
            <Users size={16} strokeWidth={1.5} className="text-olive" />
            <h3 className="font-serif font-semibold text-ink text-lg">Squad Check-In</h3>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {submissions.length === 0 ? (
              <p className="text-ink-muted text-xs italic py-4">Waiting for friends to drop their spots...</p>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.userId}
                  className="flex items-center justify-between p-2.5 rounded-[6px] bg-surface-alt border border-hairline"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-olive-soft border border-olive-border flex items-center justify-center text-[10px] font-semibold text-olive uppercase">
                      {(sub.username || 'U')[0]}
                    </div>
                    <span className="text-xs text-ink font-medium truncate">{sub.username || 'Friend'}</span>
                  </div>
                  <span className="badge-olive">Ready</span>
                </div>
              ))
            )}
          </div>
        </div>

        {isHost && (
          <div className="border-t border-hairline pt-4 mt-6">
            <button
              onClick={onFindPlaces}
              disabled={submissions.length === 0}
              className="w-full btn-olive py-2.5 text-xs"
            >
              Find Midpoint &amp; Spots
            </button>
            <p className="text-[11px] text-ink-muted text-center mt-2 leading-tight">
              Finds the central spot fair to everyone checked in.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OutingFilters;
