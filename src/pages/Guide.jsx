import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Users,
  Tv,
  MapPin,
  MessageSquare,
  HelpCircle,
  ArrowRight,
  Sliders,
  Shield,
  Heart,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Zap,
  Target,
  Gamepad2,
  BookOpen,
  LogIn,
  Camera,
} from 'lucide-react';
import Logo from '../components/layout/Logo';

const Guide = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqList = [
    {
      q: 'What is Where To? and why was it created?',
      a: "Where To? is a real-time collaborative social platform built to end the endless 'Where should we go?' group chat loop. Whether you are exploring spots solo, finding a geographic midpoint with friends, picking a movie, or hosting an open hangout, Where To? helps everyone decide together.",
    },
    {
      q: 'Do my friends need an account to join a room?',
      a: 'Signed-in members can create rooms, save places, send direct messages, and post open hangouts. Creating an account with Google, GitHub, or email OTP takes a moment and unlocks Host Controls, Direct Messages, and Saved Places.',
    },
    {
      q: 'How does the Midpoint Calculator in Outing Lounge work?',
      a: 'Each friend drops their pin (via GPS or city search). We compute the centroid of everyone’s locations and pull nearby cafes, restaurants, parks, and hangouts around the middle so nobody has to travel far alone.',
    },
    {
      q: 'How can I sign up or log in safely?',
      a: 'Where To? supports one-click Google and GitHub OAuth alongside email verification with a 6-digit OTP code—keeping spam and throwaway accounts out.',
    },
    {
      q: 'How does Host Request Management work when joining rooms?',
      a: 'When someone requests to join a lobby, they can attach a brief note. The host gets a real-time request card to check their profile and either accept or decline.',
    },
    {
      q: 'Can I save places for future visits?',
      a: 'Yes. Tap the heart icon on any card in Explore or Outing Results to tuck it into Saved Places, complete with coordinates and a Google Maps directions link.',
    },
    {
      q: 'How does username handle validation work?',
      a: 'Handles use letters, numbers, underscores, and periods (3–30 characters). To keep identities consistent for friends, handle changes are limited to once every 30 days.',
    },
  ];

  const tabs = [
    { id: 'all', label: 'All Topics' },
    { id: 'quickstart', label: 'Quick Start' },
    { id: 'compare', label: 'Feature Comparison' },
    { id: 'explore', label: 'Explore Mode' },
    { id: 'rooms', label: 'Group Rooms' },
    { id: 'lounges', label: 'Lounges' },
    { id: 'social', label: 'DMs & Memories' },
    { id: 'faq', label: 'FAQ' },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-14">
        {/* ─── HERO HEADER ──────────────────────────────────────────────── */}
        <div className="text-center space-y-5 border-b border-hairline pb-10">
          <span className="badge-terracotta inline-flex items-center gap-1.5">
            <HelpCircle size={12} strokeWidth={1.5} /> Field Guide
          </span>

          <h1 className="text-4xl sm:text-5xl font-serif font-semibold tracking-tight text-ink">
            How <span className="italic text-terracotta">Where To?</span> works
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-ink-secondary leading-relaxed">
            Stop asking. Start going. A concise handbook for solo scouting, live 30-second squad
            votes, midpoint meetups, and direct plans.
          </p>

          {/* Navigation Pills */}
          <div className="flex flex-wrap justify-center gap-2 pt-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-terracotta text-onaccent border-terracotta'
                    : 'bg-surface border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── QUICK START ROADMAP ─── */}
        {(activeTab === 'all' || activeTab === 'quickstart') && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
                <Zap size={18} strokeWidth={1.5} />
              </div>
              <div>
                <span className="editorial-kicker block">Getting Started</span>
                <h2 className="text-2xl font-serif font-semibold text-ink">
                  4-Step Quick Start
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Sign In Quickly',
                  icon: <LogIn size={18} strokeWidth={1.5} className="text-terracotta" />,
                  desc: 'Enter with Google, GitHub, or email OTP verification in seconds.',
                },
                {
                  step: '02',
                  title: 'Pick Your Mode',
                  icon: <Compass size={18} strokeWidth={1.5} className="text-olive" />,
                  desc: 'Scout places solo by vibe, or spin up a 6-character room for friends.',
                },
                {
                  step: '03',
                  title: 'Vote Together',
                  icon: <Tv size={18} strokeWidth={1.5} className="text-terracotta" />,
                  desc: 'Switch between Outing, Watch, Game, or Study lounges and run 30s polls.',
                },
                {
                  step: '04',
                  title: 'Save & Head Out',
                  icon: <Heart size={18} strokeWidth={1.5} className="text-olive" />,
                  desc: 'Bookmark favorites, set reminders, and open directions in one tap.',
                },
              ].map((item) => (
                <div key={item.step} className="editorial-card p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-9 h-9 rounded-md bg-surface-alt border border-hairline flex items-center justify-center">
                        {item.icon}
                      </div>
                      <span className="editorial-kicker">{item.step}</span>
                    </div>
                    <h3 className="font-serif font-semibold text-ink text-base mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── FEATURE COMPARISON MATRIX ───── */}
        {(activeTab === 'all' || activeTab === 'compare') && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-olive-soft border border-olive-border flex items-center justify-center text-olive">
                <Sliders size={18} strokeWidth={1.5} />
              </div>
              <div>
                <span className="editorial-kicker block">Access Overview</span>
                <h2 className="text-2xl font-serif font-semibold text-ink">
                  Guest vs. Account Member
                </h2>
              </div>
            </div>

            <div className="editorial-card overflow-hidden">
              <div className="grid grid-cols-3 bg-surface-alt p-4 text-xs sm:text-sm font-medium text-ink border-b border-hairline">
                <div>Capability</div>
                <div className="text-center text-ink-secondary font-serif">Guest</div>
                <div className="text-center text-terracotta font-serif">Member</div>
              </div>

              {[
                { name: 'Public Place Search & Filtering', guest: true, account: true },
                { name: 'Google Maps Directions & Estimates', guest: true, account: true },
                { name: 'Squad Midpoint Calculator', guest: 'Demo Sandbox', account: 'Full Live Rooms' },
                { name: 'Create & Join 6-Char Room Codes', guest: false, account: true },
                { name: 'Real-Time 30s Decision Voting', guest: false, account: true },
                { name: '1-on-1 Direct Messaging & Location Pins', guest: false, account: true },
                { name: 'Save Spots to Shortlist', guest: false, account: true },
                { name: 'Outing Reminders & Trip Memories', guest: false, account: true },
              ].map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-3 p-4 text-xs sm:text-sm border-b last:border-b-0 border-hairline hover:bg-surface-alt/50 transition-colors items-center"
                >
                  <div className="font-medium text-ink">{row.name}</div>
                  <div className="text-center">
                    {row.guest === true ? (
                      <span className="inline-flex w-6 h-6 rounded-full bg-olive-soft border border-olive-border text-olive items-center justify-center">
                        <Check size={12} strokeWidth={2} />
                      </span>
                    ) : row.guest === false ? (
                      <span className="inline-flex w-6 h-6 rounded-full bg-surface-alt border border-hairline text-ink-muted items-center justify-center">
                        <X size={12} strokeWidth={1.5} />
                      </span>
                    ) : (
                      <span className="badge-neutral font-mono">{row.guest}</span>
                    )}
                  </div>
                  <div className="text-center">
                    {row.account === true ? (
                      <span className="inline-flex w-6 h-6 rounded-full bg-olive-soft border border-olive-border text-olive items-center justify-center">
                        <Check size={12} strokeWidth={2} />
                      </span>
                    ) : (
                      <span className="badge-terracotta font-mono">{row.account}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── SECTION 1: SOLO EXPLORE MODE ───────────────────────────── */}
        {(activeTab === 'all' || activeTab === 'explore') && (
          <section className="editorial-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-md bg-olive-soft border border-olive-border flex items-center justify-center text-olive">
                  <Compass size={22} strokeWidth={1.5} />
                </div>
                <div>
                  <span className="editorial-kicker text-olive">Solo &amp; Crew Scouting</span>
                  <h2 className="text-2xl font-serif font-semibold text-ink">Explore Mode</h2>
                </div>
              </div>
              <Link to="/explore" className="btn-secondary text-xs w-fit">
                Open Explore <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="editorial-card-alt p-4 space-y-2">
                <div className="flex items-center gap-2 text-terracotta font-medium text-sm">
                  <MapPin size={15} strokeWidth={1.5} /> Geolocation &amp; Radius
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Reads your browser coordinates or any searched neighborhood. Switch smoothly
                  between <strong>Nearby (2 km)</strong>, <strong>Mid-range (5 km)</strong>, and{' '}
                  <strong>Anywhere (10 km)</strong>.
                </p>
              </div>

              <div className="editorial-card-alt p-4 space-y-2">
                <div className="flex items-center gap-2 text-olive font-medium text-sm">
                  <Sliders size={15} strokeWidth={1.5} /> Company &amp; Vibe Filters
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Tailored categories for Friends, Couples, Family, or Solo outings — from reading
                  cafes and bookstores to beach sunsets.
                </p>
              </div>

              <div className="editorial-card-alt p-4 space-y-2">
                <div className="flex items-center gap-2 text-terracotta font-medium text-sm">
                  <Target size={15} strokeWidth={1.5} /> Smart Travel Estimates
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Highlights walking, cycling, and driving times side-by-side so everyone knows how
                  long it takes to get there.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ─── SECTION 2: MULTIPLAYER ROOMS & HOST CONTROLS ─────────── */}
        {(activeTab === 'all' || activeTab === 'rooms') && (
          <section className="editorial-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
                  <Users size={22} strokeWidth={1.5} />
                </div>
                <div>
                  <span className="editorial-kicker text-terracotta">Multiplayer Lobbies</span>
                  <h2 className="text-2xl font-serif font-semibold text-ink">
                    Group Rooms &amp; Host Controls
                  </h2>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to="/create-room" className="btn-primary px-3.5 py-2 text-xs">
                  Create Room
                </Link>
                <Link to="/join-room" className="btn-secondary px-3.5 py-2 text-xs">
                  Join with Code
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3.5">
                <h3 className="text-base font-serif font-semibold text-ink flex items-center gap-2">
                  <Zap className="text-terracotta" size={16} strokeWidth={1.5} /> How Rooms Work
                </h3>
                <ul className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <Check size={14} strokeWidth={2} className="text-olive mt-0.5 flex-shrink-0" />
                    <span>
                      <strong className="text-ink">6-Character Room Ticket:</strong> Share your
                      short code (e.g. <code>W7K9P2</code>) or invite connected friends via DM.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={14} strokeWidth={2} className="text-olive mt-0.5 flex-shrink-0" />
                    <span>
                      <strong className="text-ink">Public Lobbies Directory:</strong> Browse open
                      rooms, inspect headcount, and attach a quick note when requesting to join.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={14} strokeWidth={2} className="text-olive mt-0.5 flex-shrink-0" />
                    <span>
                      <strong className="text-ink">Real-Time Room Notes:</strong> Chat alongside the
                      activity and connect directly with anyone in the squad.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3.5">
                <h3 className="text-base font-serif font-semibold text-ink flex items-center gap-2">
                  <Shield className="text-olive" size={16} strokeWidth={1.5} /> Host Controls
                </h3>
                <ul className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      strokeWidth={2}
                      className="text-terracotta mt-0.5 flex-shrink-0"
                    />
                    <span>
                      <strong className="text-ink">Join Request Review:</strong> Inspect incoming
                      notes and profiles before admitting guests.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      strokeWidth={2}
                      className="text-terracotta mt-0.5 flex-shrink-0"
                    />
                    <span>
                      <strong className="text-ink">Member Management:</strong> Remove disruptive
                      members or lock in the winning outing time for everyone.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      strokeWidth={2}
                      className="text-terracotta mt-0.5 flex-shrink-0"
                    />
                    <span>
                      <strong className="text-ink">Clean Lobby Closure:</strong> Closing a room
                      disconnects participants cleanly without stray state.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* ─── SECTION 3: COLLABORATIVE LOUNGES ───────────────────────── */}
        {(activeTab === 'all' || activeTab === 'lounges') && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
                <Tv size={18} strokeWidth={1.5} />
              </div>
              <div>
                <span className="editorial-kicker block">Inside Every Room</span>
                <h2 className="text-2xl font-serif font-semibold text-ink">
                  4 Collaborative Lounges
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="editorial-card p-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="badge-terracotta inline-flex items-center gap-1.5">
                    <Tv size={12} strokeWidth={1.5} /> Watch Lounge
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted">TMDB &amp; Providers</span>
                </div>
                <h3 className="text-lg font-serif font-semibold text-ink">
                  Movie &amp; Show Picker
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Filter by genre, mood, and language, put a title on the 30-second ballot, and see
                  which streaming platforms carry the winner.
                </p>
              </div>

              <div className="editorial-card p-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="badge-olive inline-flex items-center gap-1.5">
                    <Gamepad2 size={12} strokeWidth={1.5} /> Game Lounge
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted">Live 30s Vote</span>
                </div>
                <h3 className="text-lg font-serif font-semibold text-ink">
                  Browser Games &amp; Ballots
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Pick from Skribbl, Gartic, Codenames, Chess, or Ludo and vote Yes, No, or Maybe
                  before jumping straight into a match.
                </p>
              </div>

              <div className="editorial-card p-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="badge-olive inline-flex items-center gap-1.5">
                    <BookOpen size={12} strokeWidth={1.5} /> Study Lounge
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted">Synced Pomodoro</span>
                </div>
                <h3 className="text-lg font-serif font-semibold text-ink">
                  Shared Pomodoro &amp; Tasks
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Keep everyone on the same focus/break rhythm with configurable Pomodoro durations
                  and a private checklist side by side.
                </p>
              </div>

              <div className="editorial-card p-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="badge-terracotta inline-flex items-center gap-1.5">
                    <MapPin size={12} strokeWidth={1.5} /> Outing Lounge
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted">Midpoint Centroid</span>
                </div>
                <h3 className="text-lg font-serif font-semibold text-ink">
                  Squad Midpoint Finder
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Pool everyone&apos;s starting locations, calculate the central midpoint, inspect
                  places by distance and map snippet, and vote on the winner.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ─── SECTION 4: SOCIAL & DIRECT MESSAGES ────────────────────── */}
        {(activeTab === 'all' || activeTab === 'social') && (
          <section className="editorial-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-md bg-olive-soft border border-olive-border flex items-center justify-center text-olive">
                  <MessageSquare size={20} strokeWidth={1.5} />
                </div>
                <div>
                  <span className="editorial-kicker text-olive">Social Hub</span>
                  <h2 className="text-2xl font-serif font-semibold text-ink">
                    Direct Messages &amp; Trip Memories
                  </h2>
                </div>
              </div>
              <Link to="/messages" className="btn-primary px-4 py-2 text-xs w-fit">
                <MessageSquare size={14} strokeWidth={1.5} /> Open DMs
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="editorial-card-alt p-4 space-y-2">
                <h3 className="font-serif font-semibold text-ink text-base flex items-center gap-2">
                  <MessageSquare size={15} strokeWidth={1.5} className="text-terracotta" />
                  Private DMs &amp; Meeting Pins
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Connect explicitly via chat requests, drop an embedded map pin for your meetup
                  spot, and share dashboard outing reminders with tagged friends.
                </p>
              </div>

              <div className="editorial-card-alt p-4 space-y-2">
                <h3 className="font-serif font-semibold text-ink text-base flex items-center gap-2">
                  <Camera size={15} strokeWidth={1.5} className="text-olive" />
                  Trip Memories Diary
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Keep photos and captions from past hangouts on your profile, set to Public,
                  Friends Only, or Private.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ─── SECTION 5: FAQ ACCORDION ───────────────────────────────── */}
        {(activeTab === 'all' || activeTab === 'faq') && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
                <HelpCircle size={18} strokeWidth={1.5} />
              </div>
              <div>
                <span className="editorial-kicker block">Answers</span>
                <h2 className="text-2xl font-serif font-semibold text-ink">
                  Frequently Asked Questions
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {faqList.map((item, idx) => (
                <div key={idx} className="editorial-card overflow-hidden">
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-surface-alt/60 transition-colors cursor-pointer"
                  >
                    <span className="font-serif font-semibold text-ink text-sm sm:text-base">
                      {item.q}
                    </span>
                    {openFaq === idx ? (
                      <ChevronUp
                        size={18}
                        strokeWidth={1.5}
                        className="text-terracotta flex-shrink-0"
                      />
                    ) : (
                      <ChevronDown
                        size={18}
                        strokeWidth={1.5}
                        className="text-ink-muted flex-shrink-0"
                      />
                    )}
                  </button>
                  {openFaq === idx && (
                    <div className="px-4 pb-5 sm:px-5 text-xs sm:text-sm text-ink-secondary leading-relaxed border-t border-hairline pt-3.5">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── CALL TO ACTION BANNER ─────────────────────────────────── */}
        <div className="editorial-card border-hairline-strong bg-surface-alt p-8 sm:p-12 text-center space-y-5">
          <Logo className="w-11 h-11 mx-auto" />
          <h2 className="text-3xl font-serif font-semibold text-ink">
            Stop asking. Start going.
          </h2>
          <p className="text-ink-secondary text-sm max-w-lg mx-auto leading-relaxed">
            Scout spots solo or spin up a 6-character lobby to settle tonight&apos;s plans in half
            a minute.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/explore" className="btn-primary px-6 py-3 text-sm">
              <Compass size={16} strokeWidth={1.5} /> Start Exploring
            </Link>
            <Link to="/create-room" className="btn-secondary px-6 py-3 text-sm">
              <Users size={16} strokeWidth={1.5} /> Create a Room
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Guide;
