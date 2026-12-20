import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MapPin,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Search,
  Compass,
  Users,
  Heart,
  Home as HomeIcon,
  User,
  Coffee,
  Utensils,
  Waves,
  Eye,
  Trees,
  Landmark,
  ShoppingBag,
  Music,
  Mountain,
  Activity,
  Flame,
  BookOpen,
  Film,
  Navigation,
  Footprints,
  Bike,
  Car,
  Sparkles,
  Check,
} from 'lucide-react';
import { toast } from 'react-toastify';
import useGeolocation from '../hooks/useGeolocation';
import { placeService } from '../services/placeService';
import PlaceCard from '../components/places/PlaceCard';

// ─── Config Data ────────────────────────────────────────────────
const groupCategories = [
  {
    id: 'friends',
    label: 'Friends',
    tagline: 'Squad Outings',
    desc: 'Malls, concerts, trekking, sports & street food crawls',
  },
  {
    id: 'couples',
    label: 'Couples',
    tagline: 'Quiet Getaways',
    desc: 'Beaches, cozy cafes, fine dining & sunset viewpoints',
  },
  {
    id: 'family',
    label: 'Family',
    tagline: 'All Ages Together',
    desc: 'Family beaches, parks, malls, zoos & picnic lawns',
  },
  {
    id: 'solo',
    label: 'Solo Outing',
    tagline: 'Unrushed Me-Time',
    desc: 'Reading cafes, peaceful parks, bookstores & scenic rides',
  },
];

const GroupIcon = ({ id, size = 20 }) => {
  const props = { size, strokeWidth: 1.5 };
  switch (id) {
    case 'friends':
      return <Users {...props} />;
    case 'couples':
      return <Heart {...props} />;
    case 'family':
      return <HomeIcon {...props} />;
    default:
      return <User {...props} />;
  }
};

const vibeOptions = {
  couples: [
    { id: 'beaches', label: 'Beaches & Sunsets', desc: 'Sandy shorelines, ocean breeze, and sunset walks' },
    { id: 'cafes', label: 'Cozy Cafes & Bakery', desc: 'Aromatic coffee, pastries, and unhurried talks' },
    { id: 'romantic_dining', label: 'Fine Dining', desc: 'Candlelight tables and thoughtful menus' },
    { id: 'scenic_spots', label: 'Scenic Viewpoints', desc: 'Panoramic overlooks, gardens, and quiet lookouts' },
    { id: 'nature', label: 'Stargazing & Nature', desc: 'Quiet lakesides, parks, and open night skies' },
  ],
  family: [
    { id: 'beaches', label: 'Family Beaches', desc: 'Open beaches with room to walk and relax' },
    { id: 'parks', label: 'Amusement & Parks', desc: 'Theme parks, green gardens, and outdoor play areas' },
    { id: 'malls', label: 'Malls & Shopping', desc: 'Spacious malls with arcades and food courts' },
    { id: 'zoos', label: 'Zoos & Aquariums', desc: 'Wildlife sanctuaries and aquariums' },
    { id: 'museums', label: 'Museums & Monuments', desc: 'Heritage landmarks, science halls, and galleries' },
    { id: 'picnic', label: 'Picnic Spots', desc: 'Botanical gardens, lakes, and shady lawns' },
  ],
  friends: [
    { id: 'malls', label: 'Malls & Arcades', desc: 'Shopping malls, bowling, arcade games, and bites' },
    { id: 'concerts', label: 'Concerts & Clubs', desc: 'Live music venues, bars, and late-night rooms' },
    { id: 'trekking', label: 'Adventurous Trekking', desc: 'Forts, forest trails, and sunrise hikes' },
    { id: 'sports', label: 'Sports & Turf Games', desc: 'Turf grounds, courts, and active hangouts' },
    { id: 'food_crawl', label: 'Street Food Crawl', desc: 'Local food streets, stalls, and late snacks' },
    { id: 'camping', label: 'Camping & Outdoors', desc: 'Lakeside camps, bonfires, and fresh air' },
  ],
  solo: [
    { id: 'solo_cafes', label: 'Cozy Reading Cafes', desc: 'Quiet corners, good coffee, and calm playlists' },
    { id: 'bookstores', label: 'Bookstores & Nooks', desc: 'Indie bookshops and quiet browsing rooms' },
    { id: 'nature_trails', label: 'Peaceful Nature Trails', desc: 'Botanical gardens, lakes, and morning walks' },
    { id: 'art_museums', label: 'Art Galleries & Museums', desc: 'Solo gallery walks and quiet exhibits' },
    { id: 'solo_cinema', label: 'Solo Movie Date', desc: 'Matinee screenings and quiet theater time' },
    { id: 'scenic_drives', label: 'Scenic Drives & Rides', desc: 'Coastal promenades and unhurried routes' },
  ],
};

const VibeIcon = ({ id }) => {
  const props = { size: 18, strokeWidth: 1.5 };
  switch (id) {
    case 'beaches':
      return <Waves {...props} />;
    case 'cafes':
    case 'solo_cafes':
      return <Coffee {...props} />;
    case 'romantic_dining':
    case 'food_crawl':
      return <Utensils {...props} />;
    case 'scenic_spots':
    case 'scenic_drives':
      return <Eye {...props} />;
    case 'nature':
    case 'parks':
    case 'picnic':
    case 'nature_trails':
      return <Trees {...props} />;
    case 'museums':
    case 'art_museums':
      return <Landmark {...props} />;
    case 'malls':
      return <ShoppingBag {...props} />;
    case 'concerts':
      return <Music {...props} />;
    case 'trekking':
      return <Mountain {...props} />;
    case 'sports':
      return <Activity {...props} />;
    case 'camping':
      return <Flame {...props} />;
    case 'bookstores':
      return <BookOpen {...props} />;
    case 'solo_cinema':
      return <Film {...props} />;
    default:
      return <Compass {...props} />;
  }
};

const distances = [
  { id: 2000, label: 'Nearby', desc: 'Within 2 km', kind: 'walk' },
  { id: 5000, label: 'Mid-range', desc: 'Within 5 km', kind: 'bike' },
  { id: 10000, label: 'Anywhere', desc: 'Within 10 km', kind: 'car' },
];

const featuredVibePlaces = {
  beaches: [
    { name: 'Marine Drive', city: 'Mumbai', query: 'Marine Drive, Mumbai, India' },
    { name: 'Baga Beach', city: 'Goa', query: 'Baga Beach, Goa, India' },
    { name: 'Radhanagar Beach', city: 'Andaman', query: 'Radhanagar Beach, Andaman, India' },
    { name: 'Palolem Beach', city: 'Goa', query: 'Palolem Beach, Goa, India' },
  ],
  cafes: [
    { name: 'Bandra Coffee House', city: 'Mumbai', query: 'Bandra, Mumbai, India' },
    { name: 'Cyber Hub Cafes', city: 'Gurugram', query: 'Cyber Hub, Gurugram, India' },
    { name: 'Koregaon Park Cafes', city: 'Pune', query: 'Koregaon Park, Pune, India' },
  ],
  romantic_dining: [
    { name: 'Aer Rooftop Lounge', city: 'Mumbai', query: 'Aer Rooftop, Mumbai, India' },
    { name: 'Olive Bar & Kitchen', city: 'Delhi', query: 'Olive Bar Kitchen, Delhi, India' },
    { name: 'Thalassa Waterfront', city: 'Goa', query: 'Thalassa, Goa, India' },
  ],
  scenic_spots: [
    { name: 'Bandra Fort Sunset', city: 'Mumbai', query: 'Bandra Fort, Mumbai, India' },
    { name: 'Tiger Point Views', city: 'Lonavala', query: 'Tiger Point, Lonavala, India' },
    { name: 'Nandi Hills Viewpoint', city: 'Bangalore', query: 'Nandi Hills, Bangalore, India' },
  ],
  parks: [
    { name: 'Wonderla Amusement Park', city: 'Bangalore', query: 'Wonderla, Bangalore, India' },
    { name: 'Imagicaa World Theme Park', city: 'Lonavala', query: 'Imagicaa, Lonavala, India' },
    { name: 'Sanjay Gandhi National Park', city: 'Mumbai', query: 'Sanjay Gandhi National Park, Mumbai, India' },
  ],
  malls: [
    { name: 'Phoenix Palladium Mall', city: 'Mumbai', query: 'Phoenix Palladium, Mumbai, India' },
    { name: 'DLF Mall of India', city: 'Noida', query: 'DLF Mall of India, Noida, India' },
    { name: 'Lulu International Mall', city: 'Kochi', query: 'Lulu Mall, Kochi, India' },
  ],
  zoos: [
    { name: 'Mysore Zoo & Sanctuary', city: 'Karnataka', query: 'Mysore Zoo, Karnataka, India' },
    { name: 'Veermata Jijabai Zoo', city: 'Mumbai', query: 'Byculla Zoo, Mumbai, India' },
  ],
  concerts: [
    { name: 'Hard Rock Cafe', city: 'Mumbai', query: 'Hard Rock Cafe, Mumbai, India' },
    { name: 'Hauz Khas Social Pub', city: 'Delhi', query: 'Hauz Khas Social, Delhi, India' },
    { name: 'Tito’s Nightclub Lane', city: 'Goa', query: 'Titos Lane, Goa, India' },
  ],
  trekking: [
    { name: 'Sinhagad Fort Trek', city: 'Pune', query: 'Sinhagad Fort, Pune, India' },
    { name: 'Rajmachi Fort Trail', city: 'Lonavala', query: 'Rajmachi, Lonavala, India' },
    { name: 'Triund Hill Trek', city: 'Himachal', query: 'Triund, Dharamshala, India' },
  ],
  sports: [
    { name: 'Padel & Turf Arena', city: 'Mumbai', query: 'Turf Arena, Mumbai, India' },
    { name: 'Smaaash Arcade', city: 'Gurugram', query: 'Smaaash, Gurugram, India' },
  ],
  food_crawl: [
    { name: 'Mohammad Ali Road Street Food', city: 'Mumbai', query: 'Mohammad Ali Road, Mumbai, India' },
    { name: 'Chandni Chowk Food Crawl', city: 'Delhi', query: 'Chandni Chowk, Delhi, India' },
    { name: 'VV Puram Food Street', city: 'Bangalore', query: 'VV Puram, Bangalore, India' },
  ],
  solo_cafes: [
    { name: 'Prithvi Cafe & Book Corner', city: 'Mumbai', query: 'Prithvi Cafe, Mumbai, India' },
    { name: 'Subko Coffee Roasters', city: 'Mumbai', query: 'Subko Coffee, Mumbai, India' },
    { name: 'Blue Tokai Roasters', city: 'Bangalore', query: 'Blue Tokai, Bangalore, India' },
    { name: 'Kunzum Travel Cafe', city: 'Delhi', query: 'Kunzum Travel Cafe, Delhi, India' },
  ],
  bookstores: [
    { name: 'Kitab Khana Bookstore', city: 'Mumbai', query: 'Kitab Khana, Mumbai, India' },
    { name: 'Blossom Book House', city: 'Bangalore', query: 'Blossom Book House, Bangalore, India' },
    { name: 'Bahrisons Booksellers', city: 'Delhi', query: 'Bahrisons, Delhi, India' },
  ],
  nature_trails: [
    { name: 'Cubbon Park Walkways', city: 'Bangalore', query: 'Cubbon Park, Bangalore, India' },
    { name: 'Lodhi Garden Lawns', city: 'Delhi', query: 'Lodhi Garden, Delhi, India' },
    { name: 'Sanjay Gandhi Forest Trail', city: 'Mumbai', query: 'Sanjay Gandhi National Park, Mumbai, India' },
  ],
  art_museums: [
    { name: 'CSMVS Museum & Art Gallery', city: 'Mumbai', query: 'CSMVS Museum, Mumbai, India' },
    { name: 'National Gallery of Modern Art', city: 'New Delhi', query: 'NGMA, New Delhi, India' },
    { name: 'Kiran Nadar Museum of Art', city: 'Noida', query: 'Kiran Nadar Museum, Noida, India' },
  ],
  solo_cinema: [
    { name: 'PVR Director’s Cut', city: 'Delhi', query: 'PVR Directors Cut, Delhi, India' },
    { name: 'Inox Insignia Cinema', city: 'Mumbai', query: 'Inox Insignia, Mumbai, India' },
  ],
  scenic_drives: [
    { name: 'Bandra-Worli Sea Link Ride', city: 'Mumbai', query: 'Bandra Worli Sea Link, Mumbai, India' },
    { name: 'Carter Road Promenade Walk', city: 'Mumbai', query: 'Carter Road, Mumbai, India' },
    { name: 'ECR Coastal Road Drive', city: 'Chennai', query: 'East Coast Road, Chennai, India' },
  ],
};

// ─── Step Indicator ─────────────────────────────────────────────
const StepIndicator = ({ step, currentStep }) => (
  <div
    className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-mono font-semibold border transition-colors ${
      step < currentStep
        ? 'bg-olive border-olive text-onaccent'
        : step === currentStep
        ? 'bg-terracotta-soft border-terracotta text-terracotta'
        : 'bg-surface border-hairline text-ink-muted'
    }`}
  >
    {step < currentStep ? <Check size={14} strokeWidth={2} /> : `0${step}`}
  </div>
);

// ─── Skeleton Loader ─────────────────────────────────────────────
const PlaceSkeleton = () => (
  <div className="editorial-card overflow-hidden">
    <div className="h-28 bg-surface-alt border-b border-hairline animate-pulse" />
    <div className="p-4 space-y-3">
      <div className="h-4 bg-surface-alt rounded-sm w-3/4 animate-pulse" />
      <div className="h-3 bg-surface-alt rounded-sm w-1/2 animate-pulse" />
      <div className="h-9 bg-surface-alt rounded-md animate-pulse" />
    </div>
  </div>
);

// ─── Main Explore Page ───────────────────────────────────────────
const Explore = () => {
  const [searchParams] = useSearchParams();
  const initialGroup = searchParams.get('group');
  const initialVibe = searchParams.get('vibe');
  const validGroup = initialGroup && vibeOptions[initialGroup] ? initialGroup : null;
  const validVibe =
    validGroup &&
    initialVibe &&
    (initialVibe === 'all' || vibeOptions[validGroup].some((v) => v.id === initialVibe))
      ? initialVibe
      : null;

  const [step, setStep] = useState(validGroup && validVibe ? 3 : validGroup ? 2 : 1);
  const [groupCategory, setGroupCategory] = useState(validGroup);
  const [vibe, setVibe] = useState(validVibe);
  const [distance, setDistance] = useState(5000);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [resolvedLocationText, setResolvedLocationText] = useState('');
  const [locationMode, setLocationMode] = useState('current');

  // Autocomplete states & refs
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [activeInputId, setActiveInputId] = useState(null);
  const typingTimeoutRef = useRef(null);

  const { location, loading: geoLoading, getLocation } = useGeolocation();

  // Handle Autocomplete Input
  const handleInputChange = (val, inputId) => {
    setLocationQuery(val);
    setActiveInputId(inputId);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (!val.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setShowSuggestions(true);
    setSuggestionsLoading(true);

    typingTimeoutRef.current = setTimeout(async () => {
      try {
        const data = await placeService.getAutocompleteSuggestions(
          val,
          location?.lat,
          location?.lng
        );
        setSuggestions(data.suggestions || []);
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 300);
  };

  const handleInputFocus = (inputId) => {
    setActiveInputId(inputId);
    if (locationQuery.trim()) {
      setShowSuggestions(true);
    }
  };

  const handleInputBlur = () => {
    setTimeout(() => {
      setShowSuggestions(false);
    }, 200);
  };

  const handleSelectSuggestion = async (suggestion) => {
    setLocationQuery(suggestion.formatted);
    setShowSuggestions(false);
    setSuggestions([]);
    setLocationMode('custom');
    setStep(4);
    await fetchPlaces(location?.lat, location?.lng, suggestion.formatted);
  };

  // Clean up timeouts
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const handleGroupSelect = (groupId) => {
    setGroupCategory(groupId);
    setVibe(null);
    setStep(2);
  };

  const handleVibeSelect = (vibeId) => {
    setVibe(vibeId);
    setLocationMode('current');
    setStep(3);
  };

  // Core API call
  const fetchPlaces = async (lat, lng, searchQuery = '') => {
    setLoading(true);
    setError(null);
    try {
      const targetLat = lat || location?.lat;
      const targetLng = lng || location?.lng;
      const data = await placeService.getNearbyPlaces({
        lat: targetLat,
        lng: targetLng,
        locationQuery: searchQuery,
        groupCategory,
        vibe,
        distance,
      });
      setPlaces(data.places || []);

      if (data.resolvedLocation) {
        setResolvedLocationText(data.resolvedLocation.address);
      } else {
        setResolvedLocationText('');
      }

      if ((data.places || []).length === 0) {
        setError('No places found. Try selecting another vibe or searching a broader city area!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch places. Please try again.');
      toast.error('Could not load places. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Automatically fetch places when Step 4 is reached
  useEffect(() => {
    if (step === 4 && locationMode === 'current') {
      if (location.lat && location.lng) {
        fetchPlaces(location.lat, location.lng);
      } else if (!geoLoading) {
        fetchPlaces(null, null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, location.lat, location.lng, geoLoading, locationMode, distance, groupCategory, vibe]);

  // Trigger search from Step 3
  const handleFindPlacesClick = async () => {
    setStep(4);
    setLoading(true);
    setError(null);

    if (locationMode === 'current') {
      if (location.lat) {
        await fetchPlaces(location.lat, location.lng);
      } else {
        getLocation();
      }
    } else {
      await fetchPlaces(location?.lat, location?.lng, locationQuery);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setLocationMode('custom');
    fetchPlaces(location?.lat, location?.lng, locationQuery);
  };

  const handleReset = () => {
    setStep(1);
    setGroupCategory(null);
    setVibe(null);
    setDistance(5000);
    setPlaces([]);
    setLocationQuery('');
    setResolvedLocationText('');
    setLocationMode('current');
    setError(null);
    setLoading(false);
    setSuggestions([]);
    setShowSuggestions(false);
    setSuggestionsLoading(false);
    setActiveInputId(null);
  };

  const handleFeaturedSpotClick = async (spot) => {
    setLocationQuery(spot.query);
    setLocationMode('custom');
    setStep(4);
    await fetchPlaces(location?.lat, location?.lng, spot.query);
  };

  const selectedGroup = groupCategories.find((g) => g.id === groupCategory);
  const currentVibeList = vibeOptions[groupCategory] || [];
  const selectedVibe = currentVibeList.find((v) => v.id === vibe);
  const selectedDist = distances.find((d) => d.id === distance);
  const currentFeaturedList = (selectedVibe && featuredVibePlaces[selectedVibe.id]) || [];

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Page Header */}
        <div className="text-center mb-10 animate-fade-in">
          <span className="badge-terracotta inline-flex items-center gap-1.5 mb-3">
            <Compass size={12} strokeWidth={1.5} />
            Field Guide · Place Explorer
          </span>
          <h1 className="font-serif font-semibold text-4xl sm:text-5xl text-ink mb-3 tracking-tight">
            Where are you heading?
          </h1>
          <p className="text-ink-secondary text-base sm:text-lg max-w-xl mx-auto">
            Pick who&apos;s coming and the mood you want — we&apos;ll pull up the right spots nearby.
          </p>
        </div>

        {/* Step Progress Tracker */}
        {step <= 3 && (
          <div className="flex items-center justify-center gap-3 mb-10 animate-fade-in">
            {['Company', 'Vibe', 'Location'].map((label, i) => (
              <div key={label} className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-1.5">
                  <StepIndicator step={i + 1} currentStep={step} />
                  <span
                    className={`editorial-kicker ${
                      i + 1 === step
                        ? 'text-terracotta'
                        : i + 1 < step
                        ? 'text-olive'
                        : 'text-ink-muted'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < 2 && (
                  <div
                    className={`w-12 sm:w-20 h-px ${
                      i + 1 < step ? 'bg-olive' : 'bg-hairline-strong'
                    } mb-5 transition-colors`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── STEP 1: Choose Group Category ── */}
        {step === 1 && (
          <div className="animate-fade-in">
            <p className="text-center text-ink-secondary text-sm font-medium mb-6">
              Who is this plan for?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {groupCategories.map((cat, idx) => (
                <button
                  key={cat.id}
                  onClick={() => handleGroupSelect(cat.id)}
                  className="editorial-card-hover p-6 text-left group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
                        <GroupIcon id={cat.id} />
                      </div>
                      <span className="editorial-kicker">0{idx + 1}</span>
                    </div>
                    <h3 className="font-serif font-semibold text-ink text-xl mb-1">{cat.label}</h3>
                    <p className="text-olive text-xs font-medium uppercase tracking-wider mb-2">
                      {cat.tagline}
                    </p>
                    <p className="text-ink-secondary text-xs leading-relaxed">{cat.desc}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink-muted group-hover:text-terracotta transition-colors">
                    <span>Choose</span>
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── STEP 2: Choose Activity / Vibe Sub-Category ── */}
        {step === 2 && (
          <div className="animate-fade-in max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-hairline">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-ghost px-2 py-1 text-xs"
              >
                <ArrowLeft size={14} strokeWidth={1.5} /> Back to Groups
              </button>
              <span className="badge-terracotta inline-flex items-center gap-1.5">
                <GroupIcon id={selectedGroup?.id} size={12} />
                {selectedGroup?.label}
              </span>
            </div>

            <h2 className="text-center font-serif font-semibold text-2xl sm:text-3xl text-ink mb-2">
              Pick a vibe or search anywhere
            </h2>
            <p className="text-center text-ink-secondary text-sm mb-6">
              Jump straight to a city or choose an activity type for {selectedGroup?.label.toLowerCase()}.
            </p>

            {/* Direct Place Search Bar */}
            <div className="mb-6 relative z-30 editorial-card p-4 sm:p-5">
              <label className="editorial-kicker mb-2.5 flex items-center gap-1.5 text-ink">
                <Search size={13} strokeWidth={1.5} className="text-terracotta" />
                <span>Search Any Landmark, Neighborhood, or City</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Type a spot (e.g. Marine Drive, Koregaon Park, Indiranagar)..."
                  value={locationQuery}
                  onChange={(e) => handleInputChange(e.target.value, 'step2')}
                  onFocus={() => handleInputFocus('step2')}
                  onBlur={handleInputBlur}
                  className="input-field"
                />
                {showSuggestions && activeInputId === 'step2' && (
                  <div className="absolute z-50 left-0 right-0 mt-1.5 bg-surface border border-hairline-strong rounded-md shadow-editorial overflow-hidden max-h-60 overflow-y-auto divide-y divide-hairline">
                    {suggestionsLoading ? (
                      <div className="p-3.5 text-sm text-ink-secondary text-center flex items-center justify-center gap-2">
                        <RefreshCw size={14} className="animate-spin text-terracotta" />
                        <span>Searching locations...</span>
                      </div>
                    ) : suggestions.length === 0 ? (
                      <div className="p-3.5 text-sm text-ink-muted text-center">
                        No matching locations found
                      </div>
                    ) : (
                      suggestions.map((s) => (
                        <button
                          key={s.placeId}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setVibe('all');
                            handleSelectSuggestion(s);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-surface-hover transition-colors cursor-pointer block"
                        >
                          <div className="text-ink font-medium text-sm">
                            {s.name || s.formatted.split(',')[0]}
                          </div>
                          <div className="text-ink-muted text-xs mt-0.5 truncate">
                            {s.formatted}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Unfiltered option */}
            <div className="mb-7">
              <button
                type="button"
                onClick={() => {
                  setVibe('all');
                  setStep(3);
                }}
                className="w-full editorial-card-hover p-5 text-left group cursor-pointer border-olive-border bg-olive-soft flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-md bg-surface border border-olive-border flex items-center justify-center text-olive flex-shrink-0">
                    <Compass size={20} strokeWidth={1.5} />
                  </div>
                  <div>
                    <h4 className="font-serif font-semibold text-ink text-lg mb-0.5 flex items-center gap-2 flex-wrap">
                      <span>Explore All Spots &amp; Landmarks</span>
                      <span className="badge-olive">Unfiltered</span>
                    </h4>
                    <p className="text-ink-secondary text-xs leading-relaxed">
                      Pull up notable cafes, parks, malls, beaches &amp; landmarks without narrowing the category.
                    </p>
                  </div>
                </div>
                <ArrowRight size={18} strokeWidth={1.5} className="text-olive flex-shrink-0" />
              </button>
            </div>

            <span className="editorial-kicker block mb-3.5">Or Pick a Category</span>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {currentVibeList.map((v) => (
                <button
                  key={v.id}
                  onClick={() => handleVibeSelect(v.id)}
                  className="editorial-card-hover p-5 text-left group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-md bg-surface-alt border border-hairline flex items-center justify-center text-terracotta mb-3.5">
                      <VibeIcon id={v.id} />
                    </div>
                    <h4 className="font-serif font-semibold text-ink text-base mb-1">{v.label}</h4>
                    <p className="text-ink-secondary text-xs leading-relaxed">{v.desc}</p>
                  </div>
                  <div className="mt-4 flex justify-end text-ink-muted group-hover:text-terracotta transition-colors">
                    <ArrowRight size={15} strokeWidth={1.5} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── STEP 3: Location Selection ── */}
        {step === 3 && (
          <div className="animate-fade-in text-center max-w-2xl mx-auto editorial-card p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 mb-6 pb-4 border-b border-hairline flex-wrap">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-ghost px-2 py-1 text-xs"
              >
                <ArrowLeft size={14} strokeWidth={1.5} /> Back to Vibes
              </button>
              <div className="inline-flex items-center gap-2 badge-neutral">
                <span>{selectedGroup?.label}</span>
                <span>·</span>
                <span>{selectedVibe?.label || 'All Spots'}</span>
              </div>
            </div>

            <h3 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-2">
              Where should we look?
            </h3>
            <p className="text-ink-secondary text-sm mb-6">
              Search around your current GPS location or enter a city.
            </p>

            {/* Featured / Famous Spots Quick Selector */}
            {currentFeaturedList.length > 0 && (
              <div className="mb-6 text-left editorial-card-alt p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="editorial-kicker text-ink flex items-center gap-1.5">
                    <Sparkles size={12} strokeWidth={1.5} className="text-terracotta" />
                    Notable Spots
                  </span>
                  <span className="text-[11px] text-olive font-medium">One-tap search</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentFeaturedList.map((spot) => (
                    <button
                      key={spot.name}
                      type="button"
                      onClick={() => handleFeaturedSpotClick(spot)}
                      className="px-3 py-1.5 rounded-sm bg-surface border border-hairline text-ink text-xs font-medium hover:border-terracotta hover:text-terracotta transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <span>{spot.name}</span>
                      <span className="text-ink-muted text-[11px]">({spot.city})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 2 Main Location Options Toggle (Only when vibe is 'all') */}
            {vibe === 'all' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
                <button
                  type="button"
                  onClick={() => setLocationMode('current')}
                  className={`p-5 rounded-md text-left border transition-colors cursor-pointer flex flex-col justify-between ${
                    locationMode === 'current'
                      ? 'bg-terracotta-soft border-terracotta text-ink'
                      : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                  }`}
                >
                  <div>
                    <Navigation
                      size={20}
                      strokeWidth={1.5}
                      className={`mb-2.5 ${
                        locationMode === 'current' ? 'text-terracotta' : 'text-ink-muted'
                      }`}
                    />
                    <h4 className="font-serif font-semibold text-ink text-base mb-1">
                      Near Me Right Now
                    </h4>
                    <p className="text-ink-secondary text-xs leading-relaxed">
                      Use browser GPS coordinates to find spots around where you are.
                    </p>
                  </div>
                  {locationMode === 'current' && (
                    <span className="text-terracotta font-medium text-xs mt-3 inline-flex items-center gap-1">
                      <Check size={12} strokeWidth={2} /> Selected
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setLocationMode('custom')}
                  className={`p-5 rounded-md text-left border transition-colors cursor-pointer flex flex-col justify-between ${
                    locationMode === 'custom'
                      ? 'bg-terracotta-soft border-terracotta text-ink'
                      : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                  }`}
                >
                  <div>
                    <Search
                      size={20}
                      strokeWidth={1.5}
                      className={`mb-2.5 ${
                        locationMode === 'custom' ? 'text-terracotta' : 'text-ink-muted'
                      }`}
                    />
                    <h4 className="font-serif font-semibold text-ink text-base mb-1">
                      Search Another Area
                    </h4>
                    <p className="text-ink-secondary text-xs leading-relaxed">
                      Type a city, neighborhood, or landmark anywhere you plan to visit.
                    </p>
                  </div>
                  {locationMode === 'custom' && (
                    <span className="text-terracotta font-medium text-xs mt-3 inline-flex items-center gap-1">
                      <Check size={12} strokeWidth={2} /> Selected
                    </span>
                  )}
                </button>
              </div>
            ) : null}

            {/* Config Option A: GPS Search Radius */}
            {locationMode === 'current' && (
              <div className="text-left mb-7">
                <label className="editorial-kicker block mb-3 text-center">
                  How Far Should We Look?
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {distances.map((d) => {
                    const isSelected = distance === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDistance(d.id)}
                        className={`p-4 text-center cursor-pointer border transition-colors rounded-md ${
                          isSelected
                            ? 'bg-terracotta-soft border-terracotta text-ink'
                            : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                        }`}
                      >
                        <div
                          className={`mx-auto mb-1.5 flex justify-center ${
                            isSelected ? 'text-terracotta' : 'text-ink-muted'
                          }`}
                        >
                          {d.kind === 'walk' ? (
                            <Footprints size={18} strokeWidth={1.5} />
                          ) : d.kind === 'bike' ? (
                            <Bike size={18} strokeWidth={1.5} />
                          ) : (
                            <Car size={18} strokeWidth={1.5} />
                          )}
                        </div>
                        <p className="font-serif font-semibold text-ink text-sm">{d.label}</p>
                        <p className="text-ink-muted text-[11px]">{d.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Config Option B: Area/City Autocomplete Input */}
            {locationMode === 'custom' && (
              <div className="mb-7 text-left">
                <label className="editorial-kicker block mb-2">
                  Type Place, Area, or City
                </label>
                <div className="relative z-30">
                  <input
                    type="text"
                    placeholder="e.g. Goa, Bandra, Juhu Beach, Indiranagar"
                    value={locationQuery}
                    onChange={(e) => handleInputChange(e.target.value, 'step3')}
                    onFocus={() => handleInputFocus('step3')}
                    onBlur={handleInputBlur}
                    className="input-field"
                  />
                  {showSuggestions && activeInputId === 'step3' && (
                    <div className="absolute z-50 left-0 right-0 mt-1.5 bg-surface border border-hairline-strong rounded-md shadow-editorial overflow-hidden max-h-60 overflow-y-auto divide-y divide-hairline">
                      {suggestionsLoading ? (
                        <div className="p-3.5 text-sm text-ink-secondary text-center flex items-center justify-center gap-2">
                          <RefreshCw size={14} className="animate-spin text-terracotta" />
                          <span>Searching locations...</span>
                        </div>
                      ) : suggestions.length === 0 ? (
                        <div className="p-3.5 text-sm text-ink-muted text-center">
                          No matching locations found
                        </div>
                      ) : (
                        suggestions.map((s) => (
                          <button
                            key={s.placeId}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectSuggestion(s);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-surface-hover transition-colors cursor-pointer block"
                          >
                            <div className="text-ink font-medium text-sm">
                              {s.name || s.formatted.split(',')[0]}
                            </div>
                            <div className="text-ink-muted text-xs mt-0.5 truncate">
                              {s.formatted}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Find Places Action Button */}
            <button
              type="button"
              onClick={handleFindPlacesClick}
              disabled={locationMode === 'custom' && !locationQuery.trim()}
              className="btn-primary w-full py-3.5 text-sm"
            >
              <span>Find Spots for {selectedGroup?.label}</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        )}

        {/* ── STEP 4: Results Display ── */}
        {step === 4 && (
          <div className="animate-fade-in">
            {/* Filter Summary Header */}
            <div className="editorial-card relative z-30 p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-ink-secondary">
                <span className="badge-neutral">{selectedGroup?.label}</span>
                {selectedVibe && <span className="badge-neutral">{selectedVibe.label}</span>}
                {locationMode === 'current' && selectedDist && (
                  <span className="badge-neutral">{selectedDist.desc}</span>
                )}
                {resolvedLocationText && (
                  <span className="badge-terracotta inline-flex items-center gap-1 max-w-[220px] truncate">
                    <MapPin size={11} strokeWidth={1.5} className="flex-shrink-0" />
                    <span className="truncate">{resolvedLocationText}</span>
                  </span>
                )}
                {places.length > 0 && (
                  <span className="badge-olive">{places.length} spots found</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 md:flex-initial">
                  <div className="relative flex-1 md:w-52">
                    <input
                      type="text"
                      placeholder="Try another neighborhood..."
                      value={locationQuery}
                      onChange={(e) => handleInputChange(e.target.value, 'step4')}
                      onFocus={() => handleInputFocus('step4')}
                      onBlur={handleInputBlur}
                      className="input-field py-2 text-xs"
                    />
                    {showSuggestions && activeInputId === 'step4' && (
                      <div className="absolute z-50 left-0 right-0 mt-1.5 bg-surface border border-hairline-strong rounded-md shadow-editorial overflow-hidden max-h-60 overflow-y-auto divide-y divide-hairline md:w-64 md:left-auto md:right-0">
                        {suggestionsLoading ? (
                          <div className="p-3 text-xs text-ink-secondary text-center flex items-center justify-center gap-2">
                            <RefreshCw size={12} className="animate-spin text-terracotta" />
                            <span>Searching...</span>
                          </div>
                        ) : suggestions.length === 0 ? (
                          <div className="p-3 text-xs text-ink-muted text-center">
                            No locations found
                          </div>
                        ) : (
                          suggestions.map((s) => (
                            <button
                              key={s.placeId}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectSuggestion(s);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-surface-hover transition-colors cursor-pointer block"
                            >
                              <div className="text-ink font-medium text-xs truncate">
                                {s.name || s.formatted.split(',')[0]}
                              </div>
                              <div className="text-ink-muted text-[10px] mt-0.5 truncate">
                                {s.formatted}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!locationQuery.trim()}
                    className="btn-primary px-3 py-2 text-xs"
                  >
                    Go
                  </button>
                </form>
                <button onClick={handleReset} className="btn-ghost text-xs px-3 py-2">
                  <RefreshCw size={12} strokeWidth={1.5} />
                  Start Over
                </button>
              </div>
            </div>

            {!loading && places.length === 0 && !error && (
              <div className="editorial-card p-8 text-center">
                <p className="text-sm text-ink-secondary">No places loaded yet.</p>
              </div>
            )}

            {/* Loading skeletons */}
            {loading && (
              <div>
                <p className="text-center text-ink-secondary text-sm mb-6 font-medium">
                  Scouting spots for {selectedGroup?.label}...
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[...Array(6)].map((_, i) => (
                    <PlaceSkeleton key={i} />
                  ))}
                </div>
              </div>
            )}

            {/* Error state */}
            {error && (
              <div className="editorial-card p-8 text-center max-w-md mx-auto">
                <AlertCircle className="text-terracotta mx-auto mb-3" size={28} strokeWidth={1.5} />
                <p className="text-sm text-ink-secondary mb-5">{error}</p>
                <button onClick={handleFindPlacesClick} className="btn-secondary text-xs mx-auto">
                  <RefreshCw size={13} strokeWidth={1.5} />
                  Try Again
                </button>
              </div>
            )}

            {/* Places grid */}
            {!loading && places.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {places.map((place) => (
                  <PlaceCard key={place.osmId} place={place} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Explore;
