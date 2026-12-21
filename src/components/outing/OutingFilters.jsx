import { useState, useEffect } from 'react';
import useGeolocation from '../../hooks/useGeolocation';
import { FiMapPin, FiCompass, FiUsers, FiCheckCircle } from 'react-icons/fi';
import { toast } from 'react-toastify';

const MOODS = [
  { id: 'chill', label: 'Chill 🌳' },
  { id: 'foodie', label: 'Foodie 🍔' },
  { id: 'adventure', label: 'Adventure 🏂' },
  { id: 'romantic', label: 'Romantic 🌅' },
  { id: 'study', label: 'Study 📚' },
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
    adventureType: 'any'
  });

  // Automatically fetch location on mount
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
    toast.success('Your preferences submitted! 📍');
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col md:flex-row gap-6 animate-slide-up pb-8">
      {/* 1. Selection & Submission Panel */}
      <div className="flex-1 glass-card p-6 border-border">
        <h3 className="font-display font-semibold text-ink text-base mb-6 flex items-center gap-2">
          <FiMapPin className="text-primary" /> Set Your Preference
        </h3>

        <div className="space-y-5">
          {/* Location Status */}
          <div>
            <label className="block text-faint text-xs font-semibold uppercase tracking-wider mb-2">
              Your Coordinates
            </label>
            <div className="flex items-center gap-3 bg-surface-tint rounded-xl p-3 border border-border">
              {geoLoading ? (
                <div className="flex items-center gap-2 text-xs text-faint">
                  <div className="w-4 h-4 border border-border-strong border-t-primary-500 rounded-full animate-spin" />
                  <span>Acquiring location...</span>
                </div>
              ) : location.lat ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-primary flex items-center gap-1.5 font-medium">
                    <FiCheckCircle /> Location Acquired
                  </span>
                  <span className="text-[10px] text-faint font-mono">
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2">
                  <span className="text-xs text-danger leading-tight">
                    {geoError || 'Location permissions needed.'}
                  </span>
                  <button
                    onClick={getLocation}
                    className="text-xs font-bold text-primary hover:text-primary underline text-left"
                  >
                    Grant Access
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mood Selector */}
          <div>
            <label className="block text-faint text-xs font-semibold uppercase tracking-wider mb-2">
              Select Mood
            </label>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  disabled={submitted}
                  onClick={() => setMood(m.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer
                    ${mood === m.id
                      ? 'bg-primary-soft border-primary/30 text-primary'
                      : 'bg-surface-tint border-border text-muted hover:bg-primary-soft'
                    }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Filters Panel (shown when Foodie or Adventure is selected) */}
          {!submitted && mood === 'foodie' && (
            <div className="bg-surface-tint p-4 rounded-xl border border-border space-y-4 animate-slide-up">
              <p className="text-[10px] uppercase font-bold text-faint tracking-wider">Customize Foodie Vibe</p>
              
              <div className="grid grid-cols-2 gap-3">
                {/* Diet */}
                <div>
                  <label className="block text-faint text-[10px] mb-1 font-semibold">Diet Preference</label>
                  <select
                    value={subFilters.diet}
                    onChange={(e) => setSubFilters(prev => ({ ...prev, diet: e.target.value }))}
                    className="w-full bg-canvas border border-border text-ink rounded-lg p-1.5 text-xs focus:outline-none focus:border-primary/30 cursor-pointer"
                  >
                    <option value="any">🍔 Any Food</option>
                    <option value="veg">🥗 Veg Only</option>
                  </select>
                </div>

                {/* Food Type */}
                <div>
                  <label className="block text-faint text-[10px] mb-1 font-semibold">Food Category</label>
                  <select
                    value={subFilters.foodType}
                    onChange={(e) => setSubFilters(prev => ({ ...prev, foodType: e.target.value }))}
                    className="w-full bg-canvas border border-border text-ink rounded-lg p-1.5 text-xs focus:outline-none focus:border-primary/30 cursor-pointer"
                  >
                    <option value="any">🍽️ All Options</option>
                    <option value="junk_food">🍟 Junk Food</option>
                    <option value="cuisine">🍷 Fine Dining</option>
                    <option value="food_cart">🚚 Street Carts / Trucks</option>
                  </select>
                </div>
              </div>

              {/* Budget selector */}
              <div>
                <label className="block text-faint text-[10px] mb-1.5 font-semibold">Budget Category</label>
                <div className="flex gap-2">
                  {[
                    { id: 'any', label: 'All' },
                    { id: 'cheap', label: '$ (Cheap)' },
                    { id: 'moderate', label: '$$ (Mod)' },
                    { id: 'expensive', label: '$$$ (Prem)' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSubFilters(prev => ({ ...prev, budget: opt.id }))}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer
                        ${subFilters.budget === opt.id
                          ? 'bg-primary-soft border-primary/30 text-primary'
                          : 'bg-surface-tint border-border text-muted hover:bg-primary-soft'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!submitted && mood === 'adventure' && (
            <div className="bg-surface-tint p-4 rounded-xl border border-border space-y-3 animate-slide-up">
              <p className="text-[10px] uppercase font-bold text-faint tracking-wider">Customize Adventure Vibe</p>
              <div>
                <label className="block text-faint text-[10px] mb-1.5 font-semibold">Adventure Category</label>
                <select
                  value={subFilters.adventureType}
                  onChange={(e) => setSubFilters(prev => ({ ...prev, adventureType: e.target.value }))}
                  className="w-full bg-canvas border border-border text-ink rounded-lg p-2 text-xs focus:outline-none focus:border-primary/30 cursor-pointer"
                >
                  <option value="any">🧗 Any Adventure</option>
                  <option value="nature">🌳 Nature & Forests</option>
                  <option value="beach">🌊 Beaches & Water bodies</option>
                  <option value="mountains">🏔️ Mountain Peaks</option>
                  <option value="sports">⚽ Sports Centers</option>
                </select>
              </div>
            </div>
          )}

          {/* Distance Slider */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-faint uppercase tracking-wider">Search Radius</span>
              <span className="text-primary">{(distance / 1000).toFixed(1)} km</span>
            </div>
            <input
              type="range"
              min="1000"
              max="20000"
              step="500"
              disabled={submitted}
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
              className="w-full h-1 bg-surface-tint rounded-lg appearance-none cursor-pointer accent-primary-500"
            />
          </div>

          {/* Submit preferences */}
          <button
            onClick={handleSubPreference}
            disabled={submitted || geoLoading || !location.lat}
            className="w-full btn-primary py-2.5 rounded-xl text-xs font-bold"
          >
            {submitted ? 'Preferences Logged' : 'Submit Preference'}
          </button>
        </div>
      </div>

      {/* 2. Group Submission Progress */}
      <div className="w-full md:w-80 glass-card p-6 border-border flex flex-col justify-between">
        <div>
          <h3 className="font-display font-semibold text-ink text-base mb-6 flex items-center gap-2">
            <FiUsers className="text-primary" /> Group Status
          </h3>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {submissions.length === 0 ? (
              <p className="text-faint text-xs italic">Waiting for submissions...</p>
            ) : (
              submissions.map((sub) => (
                <div key={sub.userId} className="flex items-center justify-between p-2 rounded-lg bg-white/2 border border-border-strong/3">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-primary-soft flex items-center justify-center text-[10px] font-bold text-ink uppercase">
                      {(sub.username || 'U')[0]}
                    </div>
                    <span className="text-xs text-muted font-medium truncate max-w-[120px]">{sub.username || 'Squad Member'}</span>
                  </div>
                  <span className="text-[10px] bg-sage-soft text-primary px-2 py-0.5 rounded-full font-bold">
                    Acquired
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Host controls */}
        {isHost && (
          <div className="border-t border-border pt-4 mt-6">
            <button
              onClick={onFindPlaces}
              disabled={submissions.length === 0}
              className="w-full btn-primary py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-primary to-primary-hover hover:from-primary hover:to-primary-hover hover:shadow-card-hover text-primary-foreground disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Aggregate Midpoint & Search
            </button>
            <p className="text-[10px] text-faint text-center mt-2 leading-tight">
              Combines everyone's location to search places fair to all.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OutingFilters;
