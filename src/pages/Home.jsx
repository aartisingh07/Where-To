import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { toast } from 'react-toastify';
import {
  ArrowRight, MapPin, Users, Compass, Hash, User,
  ExternalLink, X, MessageSquare,
  Bell, Plus, Send, UserPlus, Heart, KeyRound, Check,
  Globe, Lock, Radio, ChevronRight, Copy
} from 'lucide-react';
import { outingPlanService } from '../services/outingPlanService';
import { roomService } from '../services/roomService';
import { chatService } from '../services/chatService';
import { placeService } from '../services/placeService';
import { hangoutService } from '../services/hangoutService';
import useGeolocation from '../hooks/useGeolocation';
import DashboardMapPanel from '../components/home/DashboardMapPanel';
import TonightIdeaCard from '../components/home/TonightIdeaCard';
import {
  HeroRouteIllustration,
  MoodTileArtwork,
  HowItWorksStepIcon,
} from '../components/home/HomeIllustrations';
import { handleAvatarError } from '../utils/avatarHelper';

// ─── Tasteful Editorial Travel-Journal Illustration ─────────────
const EditorialHeroIllustration = () => (
  <div className="editorial-card p-5 sm:p-6 bg-surface relative overflow-hidden">
    <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
      <span className="editorial-kicker">Field Sketch · Midpoint</span>
      <span className="text-[11px] font-mono text-ink-muted">19.07° N, 72.87° E</span>
    </div>

    <svg
      viewBox="0 0 360 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto"
      aria-label="Editorial map sketch showing three friends converging on a shared meeting spot"
    >
      {/* Contour rings around meeting point */}
      <circle cx="184" cy="122" r="92" stroke="var(--border-hairline)" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="184" cy="122" r="58" stroke="var(--border-strong)" strokeWidth="1" />
      <circle cx="184" cy="122" r="24" fill="var(--accent-terracotta-soft)" stroke="var(--accent-terracotta-border)" strokeWidth="1" />

      {/* Subtle street grid lines */}
      <path d="M20 55 Q120 40 240 65 T340 50" stroke="var(--border-hairline)" strokeWidth="1" />
      <path d="M15 185 Q140 160 230 190 T345 170" stroke="var(--border-hairline)" strokeWidth="1" />
      <path d="M95 15 Q110 120 88 235" stroke="var(--border-hairline)" strokeWidth="1" />
      <path d="M275 18 Q255 125 282 238" stroke="var(--border-hairline)" strokeWidth="1" />

      {/* Dashed paths from 3 friends to midpoint */}
      <path d="M62 66 Q120 82 174 116" stroke="var(--accent-olive)" strokeWidth="1.6" strokeDasharray="4 4" />
      <path d="M298 68 Q248 92 195 117" stroke="var(--accent-olive)" strokeWidth="1.6" strokeDasharray="4 4" />
      <path d="M132 212 Q156 172 180 134" stroke="var(--accent-olive)" strokeWidth="1.6" strokeDasharray="4 4" />

      {/* Friend nodes */}
      <g>
        <circle cx="58" cy="64" r="14" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.5" />
        <text x="58" y="68" textAnchor="middle" fill="var(--accent-olive)" fontSize="11" fontWeight="600" fontFamily="DM Sans, sans-serif">A</text>
        <text x="58" y="92" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="DM Sans, sans-serif">Amit</text>
      </g>

      <g>
        <circle cx="302" cy="66" r="14" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.5" />
        <text x="302" y="70" textAnchor="middle" fill="var(--accent-olive)" fontSize="11" fontWeight="600" fontFamily="DM Sans, sans-serif">P</text>
        <text x="302" y="94" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="DM Sans, sans-serif">Priya</text>
      </g>

      <g>
        <circle cx="130" cy="214" r="14" fill="var(--bg-surface)" stroke="var(--accent-olive)" strokeWidth="1.5" />
        <text x="130" y="218" textAnchor="middle" fill="var(--accent-olive)" fontSize="11" fontWeight="600" fontFamily="DM Sans, sans-serif">R</text>
        <text x="130" y="240" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="DM Sans, sans-serif">Rahul</text>
      </g>

      {/* Center Terracotta Destination Pin */}
      <circle cx="184" cy="122" r="9" fill="var(--accent-terracotta)" />
      <circle cx="184" cy="122" r="3" fill="var(--text-on-accent)" />
      <rect x="140" y="138" width="88" height="20" rx="4" fill="var(--bg-surface)" stroke="var(--accent-terracotta-border)" strokeWidth="1" />
      <text x="184" y="151" textAnchor="middle" fill="var(--accent-terracotta)" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif">Fair Midpoint</text>

      {/* Minimal Compass Rose (Top Right) */}
      <g transform="translate(324, 24)" stroke="var(--text-muted)" strokeWidth="1">
        <line x1="0" y1="-10" x2="0" y2="10" />
        <line x1="-10" y1="0" x2="10" y2="0" />
        <text x="0" y="-13" textAnchor="middle" fill="var(--text-muted)" stroke="none" fontSize="8" fontFamily="DM Sans, sans-serif">N</text>
      </g>
    </svg>

    <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink-secondary">
      <span>Three corners of town, one fair cafe.</span>
      <span className="badge-olive">30s squad vote</span>
    </div>
  </div>
);

// ─── Logged-OUT Landing Page ────────────────────────────────────
const GuestHome = () => {
  const [mockPins, setMockPins] = useState([
    { x: 28, y: 34, name: 'Amit' },
    { x: 76, y: 38, name: 'Priya' },
    { x: 48, y: 76, name: 'Rahul' },
  ]);
  const [sandboxCategory, setSandboxCategory] = useState('cafe');

  const midpoint =
    mockPins.length > 0
      ? {
          x: Math.round(mockPins.reduce((sum, p) => sum + p.x, 0) / mockPins.length),
          y: Math.round(mockPins.reduce((sum, p) => sum + p.y, 0) / mockPins.length),
        }
      : null;

  const sandboxPlaces = {
    cafe: [
      { name: 'The Caffeine Centroid', rating: '4.8', dist: '0.2 km from center' },
      { name: 'Paper & Pour Espresso', rating: '4.6', dist: '0.5 km from center' },
      { name: 'Corner Book & Chai', rating: '4.7', dist: '0.8 km from center' },
    ],
    nature: [
      { name: 'West Ridge Overlook', rating: '4.9', dist: '0.4 km from center' },
      { name: 'Old Lake Promenade', rating: '4.8', dist: '0.9 km from center' },
      { name: 'Botanical Canopy Walk', rating: '4.5', dist: '1.1 km from center' },
    ],
    entertainment: [
      { name: 'alley & Lanes Bowling', rating: '4.7', dist: '0.3 km from center' },
      { name: 'Indie Repertory Cinema', rating: '4.6', dist: '0.7 km from center' },
      { name: 'Board & Table Lounge', rating: '4.8', dist: '1.2 km from center' },
    ],
    food: [
      { name: 'Woodfire Slice Co.', rating: '4.8', dist: '0.2 km from center' },
      { name: 'Eastside Taco Stand', rating: '4.6', dist: '0.6 km from center' },
      { name: 'Station Road Lassi', rating: '4.7', dist: '0.8 km from center' },
    ],
  };

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Hero Spread */}
        <section className="py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-slide-up">
            <div className="flex items-center gap-3">
              <span className="badge-terracotta">Issue 01 · Group Decisions</span>
              <span className="editorial-kicker">No sign-up needed to browse</span>
            </div>

            <h1 className="font-serif font-semibold text-4xl sm:text-5xl lg:text-[3.6rem] leading-[1.08] text-ink">
              Stop asking.
              <br />
              <span className="italic text-terracotta">Start going.</span>
            </h1>

            <p className="text-ink-secondary text-base sm:text-lg max-w-xl leading-relaxed">
              Get your friends into a 6-character room, drop everyone&apos;s corner of the city, and vote on a spot in 30 seconds. Less group-chat back-and-forth, more showing up.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/create-room"
                className="btn-primary inline-flex items-center gap-2 text-sm sm:text-base !px-6 !py-3"
              >
                <Hash size={17} strokeWidth={1.5} />
                Create a room
              </Link>
              <Link
                to="/join-room"
                className="btn-secondary inline-flex items-center gap-2 text-sm sm:text-base !px-6 !py-3"
              >
                <KeyRound size={17} strokeWidth={1.5} />
                Join with code
              </Link>
              <Link
                to="/explore"
                className="btn-ghost inline-flex items-center gap-1.5 text-sm text-olive hover:text-olive-hover"
              >
                <Compass size={16} strokeWidth={1.5} />
                Browse nearby spots
              </Link>
            </div>

            <div className="pt-4 border-t border-hairline flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-olive" /> 30-second live votes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta" /> Fair midpoint finder
              </span>
              <Link to="/guide" className="inline-flex items-center gap-1 text-ink-secondary hover:text-terracotta underline underline-offset-4">
                Read the Field Guide
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 animate-fade-in">
            <EditorialHeroIllustration />
          </div>
        </section>

        {/* Asymmetric Two-Path Feature Spread */}
        <section className="py-12 border-t border-hairline">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Large Feature */}
            <div className="lg:col-span-7 editorial-card p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="editorial-kicker">01 / Decide Together</span>
                  <span className="badge-olive">Squad Rooms</span>
                </div>
                <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-3">
                  One room, one timer, one clear plan.
                </h2>
                <p className="text-ink-secondary text-sm leading-relaxed mb-6 max-w-lg">
                  Spin up a private or public lobby with a 6-character ticket code. Calculate the midpoint between everyone, vote on cafes, movies, or games in 30 seconds, or run a shared Pomodoro session.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 text-xs text-ink-secondary">
                  {[
                    '6-character passcodes & public lobbies',
                    'Live 30-second squad voting rounds',
                    'Shared Pomodoro & study task list',
                    'Open Hangouts board & direct chats',
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2.5 rounded-[4px] bg-surface-alt border border-hairline">
                      <Check size={14} strokeWidth={1.75} className="text-olive mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-4 border-t border-hairline">
                <Link to="/register" className="btn-primary text-sm inline-flex items-center gap-2">
                  Create free account
                  <ArrowRight size={15} strokeWidth={1.5} />
                </Link>
                <Link to="/login" className="btn-secondary text-sm">
                  Sign in
                </Link>
              </div>
            </div>

            {/* Right Compact Feature Stack */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="editorial-card-alt p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="editorial-kicker">02 / Quick Lookup</span>
                    <Compass size={16} strokeWidth={1.5} className="text-terracotta" />
                  </div>
                  <h3 className="font-serif font-semibold text-xl text-ink mb-2">
                    Out right now? Explore nearby.
                  </h3>
                  <p className="text-ink-secondary text-xs leading-relaxed mb-4">
                    Filter cafes, bookstores, parks, or street food around your GPS or any neighborhood—no account required.
                  </p>
                </div>
                <Link to="/explore" className="btn-secondary text-xs w-fit inline-flex items-center gap-1.5">
                  Explore Places <ArrowRight size={13} strokeWidth={1.5} />
                </Link>
              </div>

              <div className="editorial-card p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="editorial-kicker">03 / Open Invites</span>
                    <Users size={16} strokeWidth={1.5} className="text-olive" />
                  </div>
                  <h3 className="font-serif font-semibold text-xl text-ink mb-2">
                    Open Hangouts board
                  </h3>
                  <p className="text-ink-secondary text-xs leading-relaxed mb-4">
                    Post whether you&apos;re up for a 1-on-1 coffee or a group meetup—or accept someone else&apos;s open invite.
                  </p>
                </div>
                <Link to="/hangouts" className="btn-ghost !px-0 text-xs w-fit inline-flex items-center gap-1.5 text-olive hover:text-olive-hover">
                  Browse Hangouts <ArrowRight size={13} strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Midpoint Sandbox */}
        <section className="py-12 border-t border-hairline">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <span className="editorial-kicker block mb-1">Interactive Sandbox</span>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink">
                Try the squad midpoint finder
              </h2>
            </div>
            <p className="text-ink-secondary text-sm max-w-md">
              Tap inside the map grid to drop where your friends are starting from and see the fair central spot.
            </p>
          </div>

          <div className="editorial-card p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {/* Grid Map Box */}
              <div className="md:col-span-5 flex flex-col">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-semibold text-ink">Tap grid to place pins</span>
                  <button
                    onClick={() => setMockPins([])}
                    className="text-xs text-terracotta hover:underline font-medium cursor-pointer"
                  >
                    Clear pins
                  </button>
                </div>

                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                    const names = ['Amit', 'Priya', 'Rahul', 'Zara', 'Sneha', 'Kabir', 'Rohan'];
                    const name = names[mockPins.length % names.length];
                    setMockPins([...mockPins, { x, y, name }]);
                  }}
                  className="relative w-full aspect-square bg-surface-alt border border-hairline-strong rounded-[6px] cursor-crosshair overflow-hidden select-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, var(--border-hairline) 1px, transparent 1px), linear-gradient(to bottom, var(--border-hairline) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                  }}
                >
                  {mockPins.map((p, idx) => (
                    <div
                      key={idx}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    >
                      <div className="w-6 h-6 rounded-full bg-olive text-onaccent flex items-center justify-center text-[10px] font-semibold border border-surface">
                        {p.name[0]}
                      </div>
                      <span className="text-[10px] bg-surface border border-hairline text-ink px-1.5 py-0.5 rounded-[4px] mt-0.5 whitespace-nowrap">
                        {p.name}
                      </span>
                    </div>
                  ))}

                  {midpoint && (
                    <div
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-10"
                      style={{ left: `${midpoint.x}%`, top: `${midpoint.y}%` }}
                    >
                      <div className="w-7 h-7 rounded-full bg-terracotta text-onaccent flex items-center justify-center border-2 border-surface">
                        <MapPin size={13} strokeWidth={1.75} />
                      </div>
                      <span className="text-[10px] bg-terracotta text-onaccent px-2 py-0.5 rounded-[4px] font-semibold mt-0.5 whitespace-nowrap uppercase tracking-wider">
                        Midpoint
                      </span>
                    </div>
                  )}

                  {mockPins.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center text-center p-6 pointer-events-none">
                      <p className="text-xs text-ink-muted">Click anywhere on this grid to place friend pins.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Venues List */}
              <div className="md:col-span-7 flex flex-col justify-between h-full">
                <div>
                  <span className="editorial-kicker block mb-2">Pick a vibe</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
                    {[
                      { id: 'cafe', label: 'Cafes' },
                      { id: 'nature', label: 'Parks' },
                      { id: 'entertainment', label: 'Play' },
                      { id: 'food', label: 'Food' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSandboxCategory(cat.id)}
                        className={`text-xs font-semibold px-3 py-2 rounded-[6px] border transition-colors cursor-pointer ${
                          sandboxCategory === cat.id
                            ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                            : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <span className="editorial-kicker block mb-2">Nearby the midpoint</span>
                  <div className="space-y-2">
                    {mockPins.length === 0 ? (
                      <div className="p-5 rounded-[6px] border border-hairline bg-surface-alt text-center text-xs text-ink-muted">
                        Drop at least one pin on the grid to preview nearby spots.
                      </div>
                    ) : (
                      (sandboxPlaces[sandboxCategory] || sandboxPlaces.cafe).map((place, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-[6px] border border-hairline bg-surface-alt flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-semibold text-ink">{place.name}</p>
                            <p className="text-[11px] text-ink-muted mt-0.5 flex items-center gap-1">
                              <MapPin size={11} strokeWidth={1.5} />
                              {place.dist}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono font-semibold text-olive bg-olive-soft border border-olive-border px-2 py-0.5 rounded-[4px]">
                            {place.rating}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink-muted font-mono">
                  <span>Pins: {mockPins.length}</span>
                  {midpoint ? (
                    <span className="text-terracotta font-semibold">
                      Center: {midpoint.x}%, {midpoint.y}%
                    </span>
                  ) : (
                    <span>Waiting for pins</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

// Module-level flag so entrance stagger & shimmer play once per visit
let hasPlayedHomeEntrance = false;

// Small count-up helper respecting prefers-reduced-motion
const CountUpNumber = ({ value }) => {
  const target = Number(value) || 0;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [display, setDisplay] = useState(prefersReduced || target <= 0 ? target : 0);

  useEffect(() => {
    if (prefersReduced || target <= 0) return;
    let start = null;
    const duration = 420;
    let rafId;
    const step = (ts) => {
      if (start === null) start = ts;
      const progress = Math.min(1, (ts - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, prefersReduced]);

  return <>{prefersReduced || target <= 0 ? target : display}</>;
};

// ─── Logged-IN Dashboard ────────────────────────────────────────
const UserHome = ({ user }) => {
  const navigate = useNavigate();
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const timeSubline =
    hour < 12
      ? 'Pick a spot nearby with friends — grab coffee and make a morning plan.'
      : hour < 17
      ? 'Pick a spot nearby with friends — for the rest of the day.'
      : 'Pick a spot nearby with friends — settle tonight’s plan in half a minute.';

  const [playEntrance] = useState(() => !hasPlayedHomeEntrance);
  useEffect(() => {
    hasPlayedHomeEntrance = true;
  }, []);

  const [plans, setPlans] = useState([]);
  const [activeRooms, setActiveRooms] = useState([]);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [savedPlacesLoaded, setSavedPlacesLoaded] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [openHangoutsCount, setOpenHangoutsCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadDMsCount, setUnreadDMsCount] = useState(0);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const { location: userLocation, loading: geoLoading, error: geoError, getLocation } = useGeolocation();

  // Fetch real nearby places only after the user grants location
  useEffect(() => {
    if (!Number.isFinite(userLocation?.lat) || !Number.isFinite(userLocation?.lng)) return;
    let active = true;
    placeService
      .getNearbyPlaces({
        lat: userLocation.lat,
        lng: userLocation.lng,
        groupCategory: 'friends',
        vibe: 'all',
        distance: 5000,
      })
      .then((data) => {
        if (active && Array.isArray(data?.places)) {
          setNearbyPlaces(data.places);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userLocation?.lat, userLocation?.lng]);

  // Dashboard Plan Notification Modal state
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planPlaceName, setPlanPlaceName] = useState('');
  const [planAddress, setPlanAddress] = useState('');
  const [planCoords, setPlanCoords] = useState(null);
  const [planPlaceSuggestions, setPlanPlaceSuggestions] = useState([]);
  const [planDateTime, setPlanDateTime] = useState('');
  const [notifyTiming, setNotifyTiming] = useState('at_time');
  const [planNotes, setPlanNotes] = useState('');
  const [friends, setFriends] = useState([]);
  const [taggedUsers, setTaggedUsers] = useState([]);
  const [tagSearch, setTagSearch] = useState('');
  const [searchingTagUser, setSearchingTagUser] = useState(false);
  const [shareInDmOnCreate, setShareInDmOnCreate] = useState(true);
  const [creatingPlan, setCreatingPlan] = useState(false);

  // Share Existing Plan in DM Modal state
  const [shareModalPlan, setShareModalPlan] = useState(null);
  const [shareRecipientIds, setShareRecipientIds] = useState([]);
  const [shareSearch, setShareSearch] = useState('');
  const [sharingPlan, setSharingPlan] = useState(false);

  const { socket } = useSocket();

  const handleRejoinRoom = async (roomId) => {
    try {
      await roomService.rejoinRoom(roomId);
      toast.success('Rejoined room.');
      navigate(`/room/${roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to rejoin room');
    }
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [plansData, roomsData, unreadData, friendsData, hangoutsData, savedData] = await Promise.all([
          outingPlanService.getMyPlans(),
          roomService.getMyRooms(),
          chatService.getUnreadCount(),
          chatService.getAcceptedFriends().catch(() => []),
          hangoutService.getPosts().catch(() => null),
          placeService.getSavedPlaces().catch(() => null),
        ]);
        setPlans(plansData || []);
        setActiveRooms(roomsData || []);
        setUnreadDMsCount(unreadData.unreadCount || 0);
        setFriends(friendsData || []);
        if (Array.isArray(hangoutsData)) {
          setOpenHangoutsCount(hangoutsData.filter((h) => h.status === 'open').length);
        }
        if (Array.isArray(savedData)) {
          setSavedPlaces(savedData);
          setSavedPlacesLoaded(true);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!socket || !user?._id) return;

    const unreadUpdateEvent = `unread-count-updated-${user._id}`;
    const dmEvent = `direct-message-${user._id}`;
    const planUpdateEvent = `outing-plan-updated-${user._id}`;

    const handleUnreadUpdate = async () => {
      try {
        const countData = await chatService.getUnreadCount();
        setUnreadDMsCount(countData.unreadCount || 0);
      } catch (err) {
        console.error('Failed to update unread count:', err);
      }
    };

    const handlePlanUpdate = async () => {
      try {
        const plansData = await outingPlanService.getMyPlans();
        setPlans(plansData || []);
      } catch (err) {
        console.error('Failed to refresh plans:', err);
      }
    };

    const handleHangoutUpdate = async (newPost) => {
      try {
        const hangoutsData = await hangoutService.getPosts();
        if (Array.isArray(hangoutsData)) {
          setOpenHangoutsCount(hangoutsData.filter((h) => h.status === 'open').length);
        }
      } catch (err) {
        console.error('Failed to refresh hangouts count:', err);
      }

      // Real-time corner toast with friend's avatar when another user posts a hangout
      if (newPost?.author?._id && newPost.author._id !== user?._id) {
        const authorName = newPost.author.name || newPost.author.username || 'A friend';
        toast.info(
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full border border-hairline overflow-hidden bg-surface-alt flex-shrink-0 flex items-center justify-center text-[11px] font-serif font-semibold text-terracotta">
              {newPost.author.avatar ? (
                <img
                  src={newPost.author.avatar}
                  alt={authorName}
                  className="w-full h-full object-cover"
                  onError={(e) => handleAvatarError(e, authorName)}
                />
              ) : (
                <span>{authorName[0]?.toUpperCase()}</span>
              )}
            </div>
            <span className="text-[13px] text-ink leading-snug">
              <strong className="font-semibold">{authorName}</strong> posted a new hangout
              {newPost.title ? `: ${newPost.title}` : ''}
            </span>
          </div>,
          { icon: false, toastId: `hangout-${newPost._id}` }
        );
      }
    };

    const handleHangoutRefreshOnly = async () => {
      try {
        const hangoutsData = await hangoutService.getPosts();
        if (Array.isArray(hangoutsData)) {
          setOpenHangoutsCount(hangoutsData.filter((h) => h.status === 'open').length);
        }
      } catch (err) {
        console.error('Failed to refresh hangouts count:', err);
      }
    };

    socket.on(unreadUpdateEvent, handleUnreadUpdate);
    socket.on(dmEvent, handleUnreadUpdate);
    socket.on(planUpdateEvent, handlePlanUpdate);
    socket.on('hangout-created', handleHangoutUpdate);
    socket.on('hangout-updated', handleHangoutRefreshOnly);
    socket.on('hangout-deleted', handleHangoutRefreshOnly);

    return () => {
      socket.off(unreadUpdateEvent, handleUnreadUpdate);
      socket.off(dmEvent, handleUnreadUpdate);
      socket.off(planUpdateEvent, handlePlanUpdate);
      socket.off('hangout-created', handleHangoutUpdate);
      socket.off('hangout-updated', handleHangoutRefreshOnly);
      socket.off('hangout-deleted', handleHangoutRefreshOnly);
    };
  }, [socket, user?._id]);

  const getCountdownString = (dateTimeString) => {
    const diff = new Date(dateTimeString) - new Date();
    if (diff <= 0) return 'Happening now';

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `In ${days}d ${hours % 24}h`;
    if (hours > 0) return `In ${hours}h ${minutes % 60}m`;
    return `In ${minutes}m`;
  };

  const handleCancelPlan = async (planId) => {
    if (!window.confirm('Cancel this outing plan? Participants will be notified.')) return;
    try {
      await outingPlanService.deletePlan(planId);
      toast.success('Outing plan cancelled');
      setPlans((prev) => prev.filter((p) => p._id !== planId));
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to cancel outing plan';
      toast.error(`Failed to cancel outing plan: ${errorMsg}`);
    }
  };

  const handlePlanPlaceInput = async (val) => {
    setPlanPlaceName(val);
    setPlanCoords(null);
    if (val.trim().length < 3) {
      setPlanPlaceSuggestions([]);
      return;
    }
    try {
      const data = await placeService.getAutocompleteSuggestions(val.trim());
      setPlanPlaceSuggestions(data?.suggestions || []);
    } catch {
      setPlanPlaceSuggestions([]);
    }
  };

  const computeRemindAt = (eventDateStr, timing) => {
    const dt = new Date(eventDateStr);
    if (Number.isNaN(dt.getTime())) return null;
    if (timing === '1h_before') return new Date(dt.getTime() - 60 * 60 * 1000);
    if (timing === '24h_before') return new Date(dt.getTime() - 24 * 60 * 60 * 1000);
    if (timing === 'same_morning') {
      const morning = new Date(dt);
      morning.setHours(9, 0, 0, 0);
      return morning;
    }
    return dt;
  };

  const resetPlanModal = () => {
    setShowPlanModal(false);
    setPlanPlaceName('');
    setPlanAddress('');
    setPlanCoords(null);
    setPlanPlaceSuggestions([]);
    setPlanDateTime('');
    setNotifyTiming('at_time');
    setPlanNotes('');
    setTaggedUsers([]);
    setTagSearch('');
    setShareInDmOnCreate(true);
  };

  const handleToggleTaggedFriend = (friend) => {
    setTaggedUsers((prev) => {
      const exists = prev.some((u) => u._id === friend._id);
      if (exists) return prev.filter((u) => u._id !== friend._id);
      return [...prev, { _id: friend._id, username: friend.username, isConnected: true }];
    });
  };

  const handleTagByUsername = async () => {
    const clean = tagSearch.trim().replace(/^@/, '');
    if (clean.length < 3) {
      toast.info('Enter at least 3 characters to tag a user');
      return;
    }
    if (clean.toLowerCase() === user?.username?.toLowerCase()) {
      toast.info('You are automatically included in your own plan');
      return;
    }

    const matchingFriend = friends.find((f) => f.username.toLowerCase() === clean.toLowerCase());
    if (matchingFriend) {
      if (!taggedUsers.some((u) => u._id === matchingFriend._id)) {
        setTaggedUsers((prev) => [...prev, { _id: matchingFriend._id, username: matchingFriend.username, isConnected: true }]);
      }
      setTagSearch('');
      return;
    }

    try {
      setSearchingTagUser(true);
      const res = await chatService.searchUser(clean);
      if (res?.user?._id) {
        if (!taggedUsers.some((u) => u._id === res.user._id)) {
          setTaggedUsers((prev) => [
            ...prev,
            {
              _id: res.user._id,
              username: res.user.username,
              isConnected: res.relationship === 'accepted',
            },
          ]);
        }
        setTagSearch('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'User not found');
    } finally {
      setSearchingTagUser(false);
    }
  };

  const handleCreateDashboardPlan = async (e) => {
    e.preventDefault();
    if (!planPlaceName.trim() || !planDateTime) {
      toast.error('Please enter a place/plan name and select a date & time');
      return;
    }

    const remindAtDate = computeRemindAt(planDateTime, notifyTiming);
    const taggedIds = taggedUsers.map((u) => u._id);
    const connectedTaggedIds = taggedUsers.filter((u) => u.isConnected).map((u) => u._id);

    try {
      setCreatingPlan(true);
      const created = await outingPlanService.createPlan({
        placeName: planPlaceName.trim(),
        address: planAddress.trim(),
        lat: planCoords?.lat ?? null,
        lng: planCoords?.lng ?? null,
        dateTime: planDateTime,
        remindAt: remindAtDate ? remindAtDate.toISOString() : planDateTime,
        notes: planNotes.trim(),
        friendIds: taggedIds,
      });

      let sharedCount = 0;
      if (shareInDmOnCreate && connectedTaggedIds.length > 0 && created?._id) {
        try {
          const shareRes = await outingPlanService.sharePlanInDM(created._id, connectedTaggedIds);
          sharedCount = shareRes?.sharedWith?.length || 0;
        } catch {
          // Plan is already saved
        }
      }

      setPlans((prev) =>
        [...prev, created].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime))
      );
      toast.success(
        sharedCount > 0
          ? `Plan saved & shared in DM with ${sharedCount} friend${sharedCount > 1 ? 's' : ''}!`
          : 'Plan & date notification saved!'
      );
      resetPlanModal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save plan notification');
    } finally {
      setCreatingPlan(false);
    }
  };

  const openSharePlanModal = (plan) => {
    setShareModalPlan(plan);
    const memberIds = new Set((plan.members || []).map((m) => (m._id || m).toString()));
    const preselected = friends.filter((f) => memberIds.has(f._id)).map((f) => f._id);
    setShareRecipientIds(preselected);
    setShareSearch('');
  };

  const toggleShareRecipient = (friendId) => {
    setShareRecipientIds((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const handleSharePlanInDM = async (e) => {
    e.preventDefault();
    if (!shareModalPlan || shareRecipientIds.length === 0) {
      toast.error('Select at least one connected friend to share in DM');
      return;
    }
    try {
      setSharingPlan(true);
      const res = await outingPlanService.sharePlanInDM(shareModalPlan._id, shareRecipientIds);
      toast.success(res.message || 'Plan notification shared in DM!');
      setShareModalPlan(null);
      setShareRecipientIds([]);
      setShareSearch('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to share plan in DM');
    } finally {
      setSharingPlan(false);
    }
  };

  const plansWithCoords = plans.filter((p) => {
    const lat = p.lat != null && p.lat !== '' ? Number(p.lat) : null;
    const lng = p.lng != null && p.lng !== '' ? Number(p.lng) : null;
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  });

  const hasLiveSpotsData =
    plansWithCoords.length > 0 || savedPlaces.length > 0 || Number.isFinite(userLocation?.lat);

  // Derive a single truthful live status line for the greeting card
  const primaryActiveRoom = activeRooms.find((r) => r.isCurrentMember !== false);
  const liveStatusLine = (() => {
    if (loading) return null;
    if (primaryActiveRoom) {
      const otherCount = Math.max(0, (primaryActiveRoom.members?.length || 1) - 1);
      if (otherCount > 0) {
        return `${otherCount} friend${otherCount === 1 ? ' is' : 's are'} in ${primaryActiveRoom.name}`;
      }
      return `Your room ${primaryActiveRoom.name} is live`;
    }
    if (plans.length > 0) {
      return `Next outing: ${plans[0].placeName} · ${getCountdownString(plans[0].dateTime)}`;
    }
    if (openHangoutsCount > 0) {
      return `${openHangoutsCount} open hangout${openHangoutsCount === 1 ? '' : 's'} waiting for someone to join`;
    }
    return null;
  })();

  const formatOutingDateLabel = (dateTimeString) => {
    const dt = new Date(dateTimeString);
    if (Number.isNaN(dt.getTime())) return 'Date TBD';
    const datePart = dt.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const timePart = dt.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${datePart} · ${timePart}`;
  };

  const formatShortTimeLabel = (dateTimeString) => {
    const dt = new Date(dateTimeString);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const hasCoordsForPlan = (plan) => {
    const lat = plan?.lat != null && plan?.lat !== '' ? Number(plan.lat) : null;
    const lng = plan?.lng != null && plan?.lng !== '' ? Number(plan.lng) : null;
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  };

  const MOOD_TILES = [
    {
      key: 'cafe',
      label: 'Cafe hop',
      caption: 'Coffee & easy catch-ups',
      to: '/explore?group=couples&vibe=cafes',
      bgVar: 'var(--accent-terracotta-soft)',
      borderVar: 'var(--accent-terracotta-border)',
    },
    {
      key: 'food',
      label: 'Late-night food',
      caption: 'Street bites & dinner',
      to: '/explore?group=friends&vibe=food_crawl',
      bgVar: 'var(--tint-sand)',
      borderVar: 'var(--border-strong)',
    },
    {
      key: 'walk',
      label: 'Walk and talk',
      caption: 'Parks & scenic paths',
      to: '/explore?group=solo&vibe=nature_trails',
      bgVar: 'var(--accent-olive-soft)',
      borderVar: 'var(--accent-olive-border)',
    },
    {
      key: 'study',
      label: 'Study date',
      caption: 'Books & quiet corners',
      to: '/explore?group=solo&vibe=solo_cafes',
      bgVar: 'var(--tint-sand)',
      borderVar: 'var(--border-strong)',
    },
    {
      key: 'games',
      label: 'Games night',
      caption: 'Arcades & group fun',
      to: '/explore?group=friends&vibe=malls',
      bgVar: 'var(--accent-terracotta-soft)',
      borderVar: 'var(--accent-terracotta-border)',
    },
    {
      key: 'new',
      label: 'Something new',
      caption: 'Unfiltered local gems',
      to: '/explore?group=friends&vibe=all',
      bgVar: 'var(--accent-olive-soft)',
      borderVar: 'var(--accent-olive-border)',
    },
  ];

  const ROOM_QUICK_STARTS = [
    {
      name: 'Cafe hop with friends',
      purpose: 'Pick two cozy cafes within walking distance',
    },
    {
      name: 'Dinner decision',
      purpose: 'Vote on where to eat tonight in 30 seconds',
    },
    {
      name: 'Weekend walk',
      purpose: 'Find a park or scenic route in the middle',
    },
  ];

  const OUTING_TEMPLATES = [
    {
      placeName: 'Cafe crawl for 4',
      notes: 'Meet for iced coffee, walk to spot #2 together',
    },
    {
      placeName: 'Sunday brunch',
      notes: 'Easy late-morning table near the midpoint',
    },
    {
      placeName: 'Evening walk & chai',
      notes: 'Meet before sunset, grab snacks along the way',
    },
  ];

  const handleOpenOutingTemplate = (tpl) => {
    setPlanPlaceName(tpl.placeName);
    setPlanNotes(tpl.notes);
    setShowPlanModal(true);
  };

  const shareInviteValue = primaryActiveRoom?.code
    ? `${window.location.origin}/join-room`
    : `${window.location.origin}/join-room`;

  const handleCopyInvite = () => {
    const textToCopy = primaryActiveRoom?.code
      ? `Join my room "${primaryActiveRoom.name}" on Where To? Code: ${primaryActiveRoom.code} — ${shareInviteValue}`
      : `Let's plan our next hangout on Where To?: ${shareInviteValue}`;
    navigator.clipboard?.writeText(textToCopy);
    setCopiedInvite(true);
    toast.success(primaryActiveRoom?.code ? 'Room invite copied!' : 'Invite link copied!');
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const entranceClass = playEntrance ? 'motion-entrance' : 'motion-entrance-done';

  return (
    <div className="min-h-screen bg-canvas pt-20 pb-10 px-4 sm:px-6 lg:px-8 relative overflow-x-clip">
      {/* Subtle drifting warm ambient background shapes (desktop only) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="ambient-blob-terracotta absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl"
          style={{ backgroundColor: 'var(--accent-terracotta)', opacity: 0.06 }}
        />
        <div
          className="ambient-blob-olive absolute top-1/2 -left-32 w-[380px] h-[380px] rounded-full blur-3xl"
          style={{ backgroundColor: 'var(--accent-olive)', opacity: 0.055 }}
        />
      </div>

      <div className="max-w-7xl mx-auto space-y-5 relative z-10">
        {/* 1 + 2. Hero (2/3) + Tonight's Idea (1/3) side by side on desktop >=1100px */}
        <div className="grid grid-cols-1 min-[1100px]:grid-cols-12 gap-5 items-stretch">
          {/* Illustrated Hero */}
          <section
            className={`min-[1100px]:col-span-8 editorial-raised rounded-[16px] p-5 sm:p-6 flex items-center ${entranceClass}`}
            style={{ '--stagger-index': 0 }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center w-full">
              <div className="order-2 sm:order-1 sm:col-span-7 space-y-3 min-w-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full border border-hairline-strong bg-surface-alt overflow-hidden flex items-center justify-center flex-shrink-0">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt={`${user?.name || user?.username}'s profile photo`}
                        className="w-full h-full object-cover"
                        onError={(e) => handleAvatarError(e, user?.username)}
                      />
                    ) : (
                      <User size={15} strokeWidth={1.5} className="text-ink-muted" />
                    )}
                  </div>
                  <p className="text-sm text-ink-secondary truncate">
                    {greeting},{' '}
                    <span
                      className={`font-semibold text-ink greeting-underline ${
                        playEntrance ? 'greeting-underline-animate' : ''
                      }`}
                    >
                      {user?.name || user?.username}
                    </span>
                  </p>
                </div>

                <h1 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[42px] text-ink leading-[1.08] tracking-tight">
                  Your day’s still open.{' '}
                  <span className="italic text-terracotta">Where to?</span>
                </h1>

                <p className="text-sm text-ink-secondary leading-snug lg:truncate">
                  {timeSubline}
                </p>

                {liveStatusLine && (
                  <p className="text-xs text-olive font-medium inline-flex items-center gap-2 max-w-full content-fade-in bg-olive-soft border border-olive-border/60 rounded-full px-3 py-1">
                    <span className="live-dot" aria-hidden="true" />
                    <span className="truncate">{liveStatusLine}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    to="/create-room"
                    className={`btn-primary text-sm inline-flex items-center gap-1.5 !px-4 !py-2.5 min-h-[44px] ${
                      playEntrance ? 'btn-shimmer-once' : ''
                    }`}
                  >
                    <Hash size={15} strokeWidth={1.6} />
                    Create a room
                  </Link>
                  <Link
                    to="/join-room"
                    className="btn-secondary text-sm inline-flex items-center gap-1.5 !px-4 !py-2.5 min-h-[44px]"
                  >
                    <KeyRound size={15} strokeWidth={1.5} />
                    Join with code
                  </Link>
                  <Link
                    to="/explore"
                    className="btn-ghost text-sm inline-flex items-center gap-1.5 !px-3 !py-2 text-olive min-h-[44px]"
                  >
                    <Compass size={15} strokeWidth={1.5} />
                    Explore
                  </Link>
                </div>
              </div>

              {/* Illustration: ~38-40% width, vertically centered */}
              <div className="order-1 sm:order-2 sm:col-span-5 max-w-[240px] sm:max-w-none mx-auto w-full flex items-center">
                <HeroRouteIllustration className="max-h-[190px]" />
              </div>
            </div>
          </section>

          {/* Tonight's Idea (vertical 1/3 card on desktop, slim horizontal on tablet/mobile) */}
          <div className={`min-[1100px]:col-span-4 ${entranceClass}`} style={{ '--stagger-index': 1 }}>
            <TonightIdeaCard
              nearbyPlaces={nearbyPlaces}
              hasLocation={Number.isFinite(userLocation?.lat)}
              geoLoading={geoLoading}
              geoError={geoError}
              onRequestLocation={getLocation}
              loading={loading}
            />
          </div>
        </div>

        {/* 3. Compact Mood Tiles Row (~96px tall, horizontal snap scroll on mobile) */}
        <section
          className={`space-y-2.5 ${entranceClass}`}
          style={{ '--stagger-index': 2 }}
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="editorial-kicker">Browse by mood</span>
            <Link
              to="/explore"
              className="text-xs font-medium text-terracotta hover:underline whitespace-nowrap"
            >
              All filters
            </Link>
          </div>

          <div className="flex lg:grid lg:grid-cols-6 gap-3 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-1 -mx-4 px-4 lg:mx-0 lg:px-0">
            {MOOD_TILES.map((tile) => (
              <Link
                key={tile.key}
                to={tile.to}
                style={{
                  backgroundColor: tile.bgVar,
                  borderColor: tile.borderVar,
                }}
                className="snap-start flex-shrink-0 w-[185px] lg:w-auto min-h-[84px] lg:min-h-[96px] rounded-[16px] border p-3.5 flex items-center gap-3 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] hover:shadow-warm-md group"
              >
                <div className="transition-transform duration-300 group-hover:rotate-[-4deg] flex-shrink-0">
                  <MoodTileArtwork moodKey={tile.key} className="w-9 h-9" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif font-semibold text-sm text-ink leading-snug truncate">
                    {tile.label}
                  </h3>
                  <p className="text-[12px] text-ink-secondary leading-tight truncate">
                    {tile.caption}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. Main 3-Column Grid: Equal height, top-aligned, compact 20px padding */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch">
          {/* Column 1: Active & Recent Rooms */}
          <section
            style={{ '--stagger-index': 4 }}
            className={`order-1 md:order-1 xl:col-span-4 editorial-card rounded-[16px] p-5 flex flex-col ${entranceClass}`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-hairline-soft">
              <div className="min-w-0">
                <span className="editorial-kicker block">Lobbies</span>
                <h2 className="font-serif font-semibold text-lg text-ink leading-snug">
                  Active &amp; Recent Rooms
                </h2>
              </div>
              <Link
                to="/join-room"
                className="text-xs font-medium text-terracotta hover:underline flex-shrink-0 whitespace-nowrap"
              >
                Browse public
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[54px] px-3.5 rounded-[12px] border border-hairline-soft bg-surface-alt flex items-center justify-between gap-3"
                  >
                    <div className="h-4 w-1/2 skeleton rounded-full" />
                    <div className="h-4 w-14 skeleton rounded-full" />
                  </div>
                ))}
              </div>
            ) : activeRooms.length === 0 ? (
              <div className="space-y-2 content-fade-in">
                {ROOM_QUICK_STARTS.slice(0, 3).map((qs) => (
                  <Link
                    key={qs.name}
                    to={`/create-room?name=${encodeURIComponent(qs.name)}&purpose=${encodeURIComponent(qs.purpose)}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[54px] rounded-[12px] border border-hairline-soft bg-surface-alt/80 hover:bg-terracotta-soft/45 hover:border-terracotta-border transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="font-serif font-semibold text-sm text-ink group-hover:text-terracotta transition-colors leading-tight truncate">
                        {qs.name}
                      </p>
                      <p className="text-xs text-ink-secondary truncate mt-0.5">{qs.purpose}</p>
                    </div>
                    <ArrowRight
                      size={14}
                      strokeWidth={1.5}
                      className="text-ink-muted group-hover:text-terracotta group-hover:translate-x-0.5 transition-all flex-shrink-0"
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="space-y-2 content-fade-in">
                {activeRooms.slice(0, 3).map((room) => {
                  const isMember = room.isCurrentMember !== false;
                  const members = room.members || [];
                  const visibleMembers = members.slice(0, 3);
                  const overflowCount = Math.max(0, members.length - visibleMembers.length);
                  const linkedPlan = plans.find((p) => p.roomId === room._id);
                  const isPublicRoom = room.isPublic !== false;

                  const rowContent = (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-serif font-semibold text-ink text-sm leading-tight truncate group-hover:text-terracotta transition-colors">
                          {room.name}
                        </h3>
                        <p className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5">
                          <span className="inline-flex items-center gap-0.5">
                            {isPublicRoom ? (
                              <Globe size={10} strokeWidth={1.5} />
                            ) : (
                              <Lock size={10} strokeWidth={1.5} />
                            )}
                            {isPublicRoom ? 'Public' : 'Private'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{members.length || 1} in room</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="flex items-center -space-x-1.5">
                          {visibleMembers.map((member, idx) => {
                            const mName = member?.username || 'Member';
                            return (
                              <div
                                key={member?._id || idx}
                                style={{ '--avatar-index': idx }}
                                className="room-avatar-pop w-6 h-6 rounded-full border-2 border-surface bg-surface-alt overflow-hidden flex items-center justify-center text-[9px] font-serif font-semibold text-terracotta"
                                title={`@${mName}`}
                              >
                                {member?.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt={`@${mName}`}
                                    className="w-full h-full object-cover"
                                    onError={(e) => handleAvatarError(e, mName)}
                                  />
                                ) : (
                                  <span>{mName[0]?.toUpperCase()}</span>
                                )}
                              </div>
                            );
                          })}
                          {overflowCount > 0 && (
                            <div className="w-6 h-6 rounded-full border-2 border-surface bg-surface flex items-center justify-center text-[9px] font-medium text-ink-secondary">
                              +{overflowCount}
                            </div>
                          )}
                        </div>

                        {isMember ? (
                          linkedPlan ? (
                            <span className="badge-neutral !py-0.5 !px-2 text-[10px]">
                              {formatShortTimeLabel(linkedPlan.dateTime)}
                            </span>
                          ) : (
                            <span className="badge-olive !py-0.5 !px-2 text-[10px] inline-flex items-center gap-1">
                              <span className="live-dot" aria-hidden="true" />
                              Live
                            </span>
                          )
                        ) : (
                          <span className="badge-terracotta !py-0.5 !px-2 text-[10px]">Rejoin</span>
                        )}
                      </div>
                    </div>
                  );

                  return isMember ? (
                    <Link
                      key={room._id}
                      to={`/room/${room._id}`}
                      className="block px-3.5 py-2.5 min-h-[54px] rounded-[12px] border border-hairline-soft bg-surface-alt/75 hover:bg-surface hover:border-hairline-strong transition-all group"
                    >
                      {rowContent}
                    </Link>
                  ) : (
                    <button
                      key={room._id}
                      type="button"
                      onClick={() => handleRejoinRoom(room._id)}
                      className="w-full text-left block px-3.5 py-2.5 min-h-[54px] rounded-[12px] border border-hairline-soft bg-surface-alt/75 hover:bg-surface hover:border-hairline-strong transition-all group cursor-pointer"
                    >
                      {rowContent}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Slim dashed Create new room row directly under list */}
            <Link
              to="/create-room"
              className="mt-2.5 w-full px-3.5 min-h-[44px] md:min-h-[40px] md:h-[40px] rounded-[12px] border border-dashed border-hairline-strong bg-surface hover:bg-surface-alt hover:border-terracotta text-ink-secondary hover:text-terracotta transition-colors flex items-center justify-center gap-1.5 text-sm font-medium"
            >
              <Plus size={14} strokeWidth={1.6} />
              Create new room
            </Link>
          </section>

          {/* Column 2: Upcoming Outings (order-3 on mobile so Map sits above Outings) */}
          <section
            style={{ '--stagger-index': 5 }}
            className={`order-3 md:order-2 xl:col-span-4 editorial-card rounded-[16px] p-5 flex flex-col ${entranceClass}`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-hairline-soft">
              <div className="min-w-0">
                <span className="editorial-kicker block">Calendar</span>
                <h2 className="font-serif font-semibold text-lg text-ink leading-snug">
                  Upcoming Outings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(true)}
                className="btn-primary !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5 flex-shrink-0 min-h-[44px] md:min-h-[34px]"
              >
                <Bell size={12} strokeWidth={1.6} />
                Add Plan
              </button>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[54px] px-3.5 rounded-[12px] border border-hairline-soft bg-surface-alt flex items-center justify-between gap-3"
                  >
                    <div className="h-4 w-2/3 skeleton rounded-full" />
                    <div className="h-4 w-4 skeleton rounded-full" />
                  </div>
                ))}
              </div>
            ) : plans.length === 0 ? (
              <div className="space-y-2 content-fade-in">
                {OUTING_TEMPLATES.slice(0, 3).map((tpl) => (
                  <button
                    key={tpl.placeName}
                    type="button"
                    onClick={() => handleOpenOutingTemplate(tpl)}
                    className="w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[54px] rounded-[12px] border border-olive-border/50 bg-olive-soft/40 hover:bg-olive-soft/75 hover:border-olive-border transition-colors group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-serif font-semibold text-sm text-ink group-hover:text-olive transition-colors leading-tight truncate">
                        {tpl.placeName}
                      </p>
                      <p className="text-xs text-ink-secondary truncate mt-0.5">{tpl.notes}</p>
                    </div>
                    <Plus size={15} strokeWidth={1.6} className="text-olive flex-shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-hairline-soft content-fade-in">
                {plans.slice(0, 3).map((plan) => {
                  const attendingCount = Math.max(1, plan.members?.length || 1);
                  const pinnedOnMap = hasCoordsForPlan(plan);
                  return (
                    <div key={plan._id} className="py-2.5 first:pt-0.5 last:pb-0.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="editorial-kicker text-terracotta truncate">
                          {formatOutingDateLabel(plan.dateTime)}
                        </span>
                        <span className="text-[11px] font-medium text-olive flex-shrink-0">
                          {getCountdownString(plan.dateTime)}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif font-semibold text-ink text-sm leading-snug truncate">
                          {plan.placeName}
                        </h3>
                        <span className="text-xs text-ink-secondary flex-shrink-0">
                          {pinnedOnMap ? 'Pinned' : 'No pin'} · {attendingCount} going
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs flex-wrap">
                        <button
                          type="button"
                          onClick={() => openSharePlanModal(plan)}
                          className="text-terracotta hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send size={11} strokeWidth={1.5} /> Share
                        </button>
                        {plan.mapsLink && (
                          <a
                            href={plan.mapsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-olive hover:underline font-medium inline-flex items-center gap-1"
                          >
                            Maps <ExternalLink size={11} strokeWidth={1.5} />
                          </a>
                        )}
                        {(plan.creator === user?._id || plan.creator?._id === user?._id) && (
                          <button
                            type="button"
                            onClick={() => handleCancelPlan(plan._id)}
                            className="text-ink-muted hover:text-terracotta font-medium cursor-pointer ml-auto"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Column 3: Warm Editorial Map Panel */}
          <div
            style={{ '--stagger-index': 6 }}
            className={`order-2 md:order-3 md:col-span-2 xl:col-span-4 flex flex-col ${entranceClass}`}
          >
            <DashboardMapPanel
              plans={plans}
              savedPlaces={savedPlaces}
              nearbyPlaces={nearbyPlaces}
              userLocation={userLocation}
              geoLoading={geoLoading}
              geoError={geoError}
              onRequestLocation={getLocation}
              loading={loading}
            />
          </div>
        </div>

        {/* 6. Compact Bring Your Squad + How It Works Row (~150-165px) */}
        <section
          style={{ '--stagger-index': 7 }}
          className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch ${entranceClass}`}
        >
          {/* Squad Invite Card */}
          <div
            className="lg:col-span-5 editorial-card rounded-[16px] p-5 flex flex-col justify-center gap-3"
            style={{ backgroundColor: 'var(--accent-terracotta-soft)' }}
          >
            <div>
              <span className="editorial-kicker text-terracotta block">Bring your squad</span>
              <h2 className="font-serif font-semibold text-lg text-ink leading-snug">
                {primaryActiveRoom?.code
                  ? `Invite friends into ${primaryActiveRoom.name}`
                  : 'Plans are better together'}
              </h2>
            </div>

            {/* Invite link field + Invite friend button on ONE row */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="flex-1 min-w-[160px] flex items-center justify-between gap-2 pl-3 pr-1.5 py-1.5 rounded-[12px] bg-surface border border-terracotta-border/70 min-h-[44px]">
                <span className="font-mono text-xs font-semibold text-ink truncate">
                  {primaryActiveRoom?.code ? primaryActiveRoom.code : 'where-to / join-room'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="btn-primary !px-2.5 !py-1.5 text-xs inline-flex items-center gap-1 flex-shrink-0"
                >
                  {copiedInvite ? (
                    <>
                      <Check size={12} strokeWidth={2} /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={12} strokeWidth={1.6} /> Copy
                    </>
                  )}
                </button>
              </div>

              <Link
                to={primaryActiveRoom?._id ? `/room/${primaryActiveRoom._id}` : '/messages'}
                className="btn-secondary !px-3.5 !py-2.5 text-xs inline-flex items-center gap-1.5 flex-shrink-0 min-h-[44px] whitespace-nowrap"
              >
                <Plus size={13} strokeWidth={1.6} />
                Invite friend
              </Link>
            </div>
          </div>

          {/* How It Works — Single horizontal strip with thin dividers */}
          <div
            className="lg:col-span-7 editorial-card rounded-[16px] p-5 flex flex-col justify-center gap-3"
            style={{ backgroundColor: 'var(--bg-surface-alt)' }}
          >
            <span className="editorial-kicker block">How it works</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline-soft">
              {[
                { step: 1, title: 'Make a room', desc: '6-letter code in one tap.' },
                { step: 2, title: 'Vote together', desc: '30-second live ballot.' },
                { step: 3, title: 'Go', desc: 'Open directions and head out.' },
              ].map((item, idx) => (
                <div
                  key={item.step}
                  className={`flex items-center gap-3 py-2.5 sm:py-1 ${
                    idx > 0 ? 'sm:pl-4' : ''
                  } ${idx < 2 ? 'sm:pr-4' : ''}`}
                >
                  <div className="flex-shrink-0">
                    <HowItWorksStepIcon step={item.step} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-semibold text-sm text-ink leading-tight">
                      {item.step}. {item.title}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-snug mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Add Plan Notification Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
          <div className="editorial-card w-full max-w-md p-6 max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-hairline mb-4">
              <h3 className="font-serif font-semibold text-lg text-ink flex items-center gap-2">
                <Bell size={17} strokeWidth={1.5} className="text-terracotta" />
                Set Plan Notification
              </h3>
              <button
                type="button"
                onClick={resetPlanModal}
                className="text-ink-muted hover:text-ink p-1 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleCreateDashboardPlan} className="space-y-4">
              <div>
                <label className="block editorial-kicker mb-1.5">Place or Plan Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kailash Lassi Near Dombivli East Station"
                  value={planPlaceName}
                  onChange={(e) => handlePlanPlaceInput(e.target.value)}
                  className="input-field text-sm"
                />
                {planPlaceSuggestions.length > 0 && (
                  <div className="mt-1.5 max-h-36 overflow-y-auto rounded-[6px] bg-surface border border-hairline-strong divide-y divide-hairline">
                    {planPlaceSuggestions.map((s) => (
                      <button
                        key={s.placeId}
                        type="button"
                        onClick={() => {
                          setPlanPlaceName(s.name || s.formatted?.split(',')[0] || planPlaceName);
                          setPlanAddress(s.formatted || '');
                          setPlanCoords({ lat: s.lat, lng: s.lon });
                          setPlanPlaceSuggestions([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-ink hover:bg-surface-alt flex items-start gap-2 cursor-pointer"
                      >
                        <MapPin size={12} strokeWidth={1.5} className="text-terracotta mt-0.5 flex-shrink-0" />
                        <span className="truncate">{s.formatted || s.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block editorial-kicker mb-1.5">
                  Address / Landmark <span className="font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dombivli East, Thane"
                  value={planAddress}
                  onChange={(e) => setPlanAddress(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block editorial-kicker mb-1.5">Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={planDateTime}
                    onChange={(e) => setPlanDateTime(e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block editorial-kicker mb-1.5">Notify When</label>
                  <select
                    value={notifyTiming}
                    onChange={(e) => setNotifyTiming(e.target.value)}
                    className="input-field text-sm cursor-pointer"
                  >
                    <option value="at_time">At exact date &amp; time</option>
                    <option value="same_morning">Same day (9:00 AM)</option>
                    <option value="1h_before">1 hour before</option>
                    <option value="24h_before">1 day (24h) before</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block editorial-kicker mb-1.5">
                  Notes <span className="font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Meet outside station gate"
                  value={planNotes}
                  onChange={(e) => setPlanNotes(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block editorial-kicker">Tag friends</label>
                  {taggedUsers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTaggedUsers([])}
                      className="text-[11px] text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Clear ({taggedUsers.length})
                    </button>
                  )}
                </div>

                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Filter friends or type @username..."
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleTagByUsername();
                      }
                    }}
                    className="input-field text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleTagByUsername}
                    disabled={searchingTagUser || !tagSearch.trim()}
                    className="btn-secondary !px-3 !py-2 text-xs inline-flex items-center gap-1"
                  >
                    <UserPlus size={12} strokeWidth={1.5} /> {searchingTagUser ? '...' : 'Tag'}
                  </button>
                </div>

                {taggedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2 p-2 rounded-[6px] bg-olive-soft border border-olive-border">
                    {taggedUsers.map((tu) => (
                      <span
                        key={tu._id}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-surface border border-olive-border text-olive text-xs font-medium"
                      >
                        @{tu.username}
                        <button
                          type="button"
                          onClick={() => setTaggedUsers((prev) => prev.filter((u) => u._id !== tu._id))}
                          className="text-ink-muted hover:text-ink cursor-pointer"
                        >
                          <X size={11} strokeWidth={1.5} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {friends.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {friends
                      .filter(
                        (f) =>
                          !tagSearch.trim() ||
                          f.username.toLowerCase().includes(tagSearch.trim().replace(/^@/, '').toLowerCase())
                      )
                      .map((friend) => {
                        const selected = taggedUsers.some((u) => u._id === friend._id);
                        return (
                          <button
                            key={friend._id}
                            type="button"
                            onClick={() => handleToggleTaggedFriend(friend)}
                            className={`px-2.5 py-1 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-olive-soft border-olive-border text-olive'
                                : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}@{friend.username}
                          </button>
                        );
                      })}
                  </div>
                )}

                {taggedUsers.some((u) => u.isConnected) && (
                  <label className="mt-2.5 flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={shareInDmOnCreate}
                      onChange={(e) => setShareInDmOnCreate(e.target.checked)}
                      className="rounded border-hairline-strong accent-terracotta cursor-pointer"
                    />
                    <span>Share this plan notification card in DM with tagged friends</span>
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={resetPlanModal}
                  disabled={creatingPlan}
                  className="btn-secondary !py-2 !px-4 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingPlan}
                  className="btn-primary !py-2 !px-5 text-sm inline-flex items-center gap-2"
                >
                  <Bell size={14} strokeWidth={1.5} />
                  {creatingPlan ? 'Saving...' : 'Set Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Plan Notification in DM Modal */}
      {shareModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
          <div className="editorial-card w-full max-w-md p-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-hairline mb-4">
              <h3 className="font-serif font-semibold text-lg text-ink flex items-center gap-2">
                <Send size={16} strokeWidth={1.5} className="text-terracotta" />
                Share Plan in DM
              </h3>
              <button
                type="button"
                onClick={() => setShareModalPlan(null)}
                className="text-ink-muted hover:text-ink p-1 cursor-pointer"
                aria-label="Close share dialog"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-3 rounded-[6px] bg-surface-alt border border-hairline mb-4 text-xs space-y-1">
              <p className="font-serif font-semibold text-ink text-sm">{shareModalPlan.placeName}</p>
              <p className="text-ink-secondary font-mono text-[11px]">
                {new Date(shareModalPlan.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              {shareModalPlan.address && <p className="text-ink-muted truncate">{shareModalPlan.address}</p>}
            </div>

            <form onSubmit={handleSharePlanInDM} className="space-y-4">
              {friends.length === 0 ? (
                <p className="text-xs text-ink-muted text-center py-4">
                  No connected DM friends yet. Connect with someone in Chats first.
                </p>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="editorial-kicker">
                      Select friends ({shareRecipientIds.length} selected)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setShareRecipientIds(
                          shareRecipientIds.length === friends.length ? [] : friends.map((f) => f._id)
                        )
                      }
                      className="text-xs text-terracotta hover:underline cursor-pointer"
                    >
                      {shareRecipientIds.length === friends.length ? 'Clear All' : 'Select All'}
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Filter connected friends..."
                    value={shareSearch}
                    onChange={(e) => setShareSearch(e.target.value)}
                    className="input-field text-xs mb-2"
                  />

                  <div className="max-h-44 overflow-y-auto space-y-1.5">
                    {friends
                      .filter(
                        (f) =>
                          !shareSearch.trim() ||
                          f.username.toLowerCase().includes(shareSearch.trim().toLowerCase())
                      )
                      .map((friend) => {
                        const selected = shareRecipientIds.includes(friend._id);
                        return (
                          <button
                            key={friend._id}
                            type="button"
                            onClick={() => toggleShareRecipient(friend._id)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] border text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'bg-olive-soft border-olive-border text-olive'
                                : 'bg-surface-alt border-hairline text-ink hover:bg-surface-hover'
                            }`}
                          >
                            <span className="font-semibold">@{friend.username}</span>
                            <span>{selected ? 'Selected' : '+ Select'}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setShareModalPlan(null)}
                  disabled={sharingPlan}
                  className="btn-secondary !py-2 !px-4 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sharingPlan || shareRecipientIds.length === 0}
                  className="btn-primary !py-2 !px-5 text-sm inline-flex items-center gap-2"
                >
                  <Send size={14} strokeWidth={1.5} />
                  {sharingPlan ? 'Sharing...' : 'Send in DM'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Root: switch between Guest and User views ──────────────────
const Home = () => {
  const { isAuthenticated, user } = useAuth();
  return isAuthenticated ? <UserHome user={user} /> : <GuestHome />;
};

export default Home;
