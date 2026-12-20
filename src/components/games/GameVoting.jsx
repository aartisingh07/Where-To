import { useEffect, useState } from 'react';
import {
  Clock,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  ExternalLink,
  ArrowLeft,
  Award,
  Calendar,
  MapPin,
  Film,
  Gamepad2,
  Compass,
  Check,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { movieService } from '../../services/movieService';
import { outingPlanService } from '../../services/outingPlanService';
import EditorialMapSnippet from '../common/EditorialMapSnippet';

const PROVIDER_LOGOS = {
  netflix: 'https://api.iconify.design/logos:netflix-icon.svg',
  'amazon prime video': 'https://api.iconify.design/logos:amazon-prime-video.svg',
  'prime video': 'https://api.iconify.design/logos:amazon-prime-video.svg',
  'disney+': 'https://api.iconify.design/logos:disney-plus.svg',
  'disney plus': 'https://api.iconify.design/logos:disney-plus.svg',
  'apple tv': 'https://api.iconify.design/logos:apple-tv.svg',
  'apple tv+': 'https://api.iconify.design/logos:apple-tv.svg',
  'hbo max': 'https://api.iconify.design/logos:hbo-max.svg',
  max: 'https://api.iconify.design/logos:hbo-max.svg',
  youtube: 'https://api.iconify.design/logos:youtube-icon.svg',
  hotstar: 'https://api.iconify.design/logos:disney-plus.svg',
  'disney+ hotstar': 'https://api.iconify.design/logos:disney-plus.svg',
  jiocinema: 'https://api.iconify.design/simple-icons:jio.svg',
};

const getProviderLogoUrl = (provider) => {
  if (!provider) return null;
  const name = (provider.provider_name || provider.name || '').toLowerCase();
  for (const [key, url] of Object.entries(PROVIDER_LOGOS)) {
    if (name.includes(key)) return url;
  }
  if (provider.logo) return provider.logo;
  if (provider.logo_path) return `https://image.tmdb.org/t/p/w92${provider.logo_path}`;
  return null;
};

const ProviderLogo = ({ name, logoUrl }) => {
  const [imgError, setImgError] = useState(false);
  const lower = (name || '').toLowerCase();

  if (lower.includes('netflix')) {
    return (
      <div className="w-6 h-6 bg-[#E50914] rounded-sm flex items-center justify-center p-1 flex-shrink-0">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current text-white">
          <path d="M5.398 0v24l4.892-1.927V9.721L15.352 24h3.25V0l-4.892 1.927v12.352L8.648 0z" />
        </svg>
      </div>
    );
  }

  if (lower.includes('prime') || lower.includes('amazon')) {
    return (
      <div className="w-6 h-6 bg-[#00A8E1] rounded-sm flex items-center justify-center p-0.5 flex-shrink-0 text-white font-bold text-[8.5px] leading-none">
        <span className="tracking-tighter">prime</span>
      </div>
    );
  }

  if (lower.includes('disney')) {
    return (
      <div className="w-6 h-6 bg-[#113CCF] rounded-sm flex items-center justify-center p-0.5 flex-shrink-0 text-white font-bold text-[10px] leading-none">
        <span>D+</span>
      </div>
    );
  }

  if (logoUrl && !imgError) {
    return (
      <div className="w-6 h-6 bg-surface rounded-sm p-0.5 flex items-center justify-center border border-hairline flex-shrink-0">
        <img
          src={logoUrl}
          alt={name}
          className="max-w-full max-h-full object-contain"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div className="w-6 h-6 bg-terracotta text-onaccent rounded-sm p-0.5 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
      {(name || 'P').substring(0, 2).toUpperCase()}
    </div>
  );
};

const ProposalIcon = ({ type }) => {
  const props = { size: 16, strokeWidth: 1.5 };
  if (type === 'outing') return <MapPin {...props} />;
  if (type === 'movie') return <Film {...props} />;
  if (type === 'activity') return <Compass {...props} />;
  return <Gamepad2 {...props} />;
};

const GameVoting = ({
  activeVote,
  tallies = { yes: 0, no: 0, maybe: 0 },
  userVote = null,
  onVote,
  isHost,
  onEnd,
  voteResult = null,
  onClear,
  roomId = null,
  onPlanScheduled = null,
}) => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);

  // Scheduling states
  const [dateTime, setDateTime] = useState('');
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');
  const [schedulingLoading, setSchedulingLoading] = useState(false);

  const item = voteResult?.item || activeVote?.item;

  const handleSchedulePlan = async () => {
    if (!dateTime || !roomId) return;
    setSchedulingLoading(true);
    try {
      const plan = await outingPlanService.createPlan({
        roomId,
        placeName: item?.name || item?.title,
        address: item?.desc || '',
        lat: item?.lat || 0,
        lng: item?.lng || 0,
        mapsLink: item?.link || '',
        dateTime: new Date(dateTime).toISOString(),
      });
      setIsScheduled(true);
      setScheduledTime(plan.dateTime);
      toast.success('Hangout plan locked and scheduled!');
      if (onPlanScheduled) onPlanScheduled(plan);
    } catch (err) {
      console.error('Failed to schedule plan:', err);
      toast.error(err.response?.data?.message || 'Could not schedule hangout plan');
    } finally {
      setSchedulingLoading(false);
    }
  };

  useEffect(() => {
    if (voteResult && voteResult.result === 'approved' && voteResult.item?.type === 'movie') {
      const fetchProviders = async () => {
        setLoadingProviders(true);
        try {
          const data = await movieService.getWatchProviders(voteResult.item.id);
          setProviders(data.providers || []);
        } catch (err) {
          console.error('Failed to load watch providers:', err);
        } finally {
          setLoadingProviders(false);
        }
      };
      fetchProviders();
    }
  }, [voteResult]);

  // Timer logic for active voting
  useEffect(() => {
    if (!activeVote || voteResult) return;

    const calculateTime = () => {
      const difference = activeVote.endTime - Date.now();
      return Math.max(0, Math.round(difference / 1000));
    };

    setTimeLeft(calculateTime());

    const interval = setInterval(() => {
      const current = calculateTime();
      setTimeLeft(current);
      if (current <= 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeVote, voteResult]);

  const totalVotes = tallies.yes + tallies.no + tallies.maybe;
  const getPercentage = (value) => {
    if (totalVotes === 0) return 0;
    return Math.round((value / totalVotes) * 100);
  };

  // 1. --- Voting Result State ("Pick of the Day" Editorial Feature) ---
  if (voteResult) {
    const isApproved = voteResult.result === 'approved';
    const resultItem = voteResult.item;
    const finalTallies = voteResult.tallies || { yes: 0, no: 0, maybe: 0 };
    const finalTotal = finalTallies.yes + finalTallies.no + finalTallies.maybe;

    return (
      <div className="flex-1 flex flex-col items-center justify-start p-5 sm:p-8 max-w-2xl mx-auto w-full animate-fade-in my-auto overflow-y-auto">
        {isApproved ? (
          <div className="editorial-card border-olive-border w-full overflow-hidden">
            {/* Editorial Top Banner */}
            <div className="bg-olive-soft border-b border-olive-border px-6 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-olive">
                <Award size={16} strokeWidth={1.5} />
                <span className="editorial-kicker text-olive">
                  Pick of the Day · Squad Consensus
                </span>
              </div>
              <span className="badge-olive">
                {finalTallies.yes} of {finalTotal || 1} in favor
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-ink mb-2 leading-tight">
                {resultItem.type === 'activity'
                  ? `Switch to ${resultItem.name}`
                  : resultItem.type === 'outing'
                  ? resultItem.name || resultItem.title
                  : resultItem.type === 'movie'
                  ? resultItem.name || resultItem.title
                  : resultItem.name || resultItem.title}
              </h2>

              <p className="text-ink-secondary text-sm mb-6 leading-relaxed">
                {resultItem.desc ||
                  (resultItem.type === 'outing'
                    ? 'Everyone agreed on this spot. Grab directions or lock a meetup time below.'
                    : resultItem.type === 'movie'
                    ? 'Feature presentation selected by the squad.'
                    : 'Your group made the call. Ready when you are.')}
              </p>

              {/* Editorial Map Feature for Approved Outings */}
              {resultItem.type === 'outing' && (
                <div className="mb-6">
                  <EditorialMapSnippet
                    lat={resultItem.lat}
                    lng={resultItem.lng}
                    label={resultItem.name || resultItem.title}
                    address={resultItem.desc}
                    mapsUrl={resultItem.link}
                    heightClass="h-44"
                  />
                </div>
              )}

              {/* Watch Providers & Poster for Movie */}
              {resultItem.type === 'movie' && (
                <div className="mb-6 editorial-card-alt p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  {resultItem.poster && (
                    <img
                      src={resultItem.poster}
                      alt={resultItem.title}
                      className="w-24 h-36 object-cover rounded-sm border border-hairline flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 w-full flex flex-col justify-between">
                    <div>
                      <span className="editorial-kicker block mb-2.5">Where to Stream</span>
                      {loadingProviders ? (
                        <div className="py-3 flex justify-start">
                          <div className="w-5 h-5 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin" />
                        </div>
                      ) : providers.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {providers.map((p, idx) => {
                            const logoUrl = getProviderLogoUrl(p);
                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-1.5 bg-surface px-2.5 py-1.5 rounded-sm border border-hairline"
                              >
                                <ProviderLogo name={p.provider_name} logoUrl={logoUrl} />
                                <span className="text-xs text-ink font-medium whitespace-nowrap">
                                  {p.provider_name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-ink-muted text-sm italic">
                          No regional streaming providers listed.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Editorial Voting Tally Ledger */}
              <div className="editorial-card-alt px-4 py-3.5 grid grid-cols-3 divide-x divide-hairline text-center mb-6">
                <div>
                  <span className="block font-serif text-xl font-semibold text-olive">
                    {finalTallies.yes}
                  </span>
                  <span className="editorial-kicker">Yes</span>
                </div>
                <div>
                  <span className="block font-serif text-xl font-semibold text-terracotta">
                    {finalTallies.no}
                  </span>
                  <span className="editorial-kicker">No</span>
                </div>
                <div>
                  <span className="block font-serif text-xl font-semibold text-ink-secondary">
                    {finalTallies.maybe}
                  </span>
                  <span className="editorial-kicker">Maybe</span>
                </div>
              </div>

              {/* Outing Scheduling Block */}
              {resultItem.type === 'outing' && (
                <div className="mb-6 editorial-card-alt p-4 border-hairline">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar size={14} strokeWidth={1.5} className="text-terracotta" />
                    <span className="editorial-kicker text-ink">Schedule Meetup</span>
                  </div>
                  {isScheduled ? (
                    <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-olive-soft border border-olive-border rounded-sm px-3.5">
                      <span className="text-olive font-medium text-xs inline-flex items-center gap-1.5">
                        <Check size={14} strokeWidth={1.75} />
                        Locked &amp; Confirmed
                      </span>
                      <span className="text-ink text-xs font-mono">
                        {new Date(scheduledTime).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  ) : isHost ? (
                    <div className="space-y-3">
                      <label className="editorial-kicker block">Select Date &amp; Time</label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="datetime-local"
                          value={dateTime}
                          onChange={(e) => setDateTime(e.target.value)}
                          className="input-field flex-1 text-xs"
                          required
                        />
                        <button
                          onClick={handleSchedulePlan}
                          disabled={schedulingLoading || !dateTime}
                          className="btn-olive text-xs whitespace-nowrap"
                        >
                          {schedulingLoading ? (
                            <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                          ) : (
                            'Confirm & Lock Plan'
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2 italic text-ink-muted text-xs flex items-center gap-2">
                      <Clock size={13} strokeWidth={1.5} />
                      Waiting for the host to pick a date and time...
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
                {resultItem.type !== 'activity' &&
                  (resultItem.type === 'outing' ? (
                    <a
                      href={resultItem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-olive w-full py-3 text-sm"
                    >
                      Open Directions
                      <ExternalLink size={14} strokeWidth={1.5} />
                    </a>
                  ) : resultItem.type === 'movie' ? (
                    <a
                      href={resultItem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary w-full py-3 text-sm"
                    >
                      View Details on TMDB
                      <ExternalLink size={14} strokeWidth={1.5} />
                    </a>
                  ) : (
                    <a
                      href={resultItem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-olive w-full py-3 text-sm"
                    >
                      Open Game
                      <ExternalLink size={14} strokeWidth={1.5} />
                    </a>
                  ))}
                <button
                  onClick={onClear}
                  className={`btn-secondary w-full py-3 text-sm ${
                    resultItem.type === 'activity' ? 'sm:col-span-2' : ''
                  }`}
                >
                  {resultItem.type === 'activity'
                    ? 'Back to Room'
                    : resultItem.type === 'outing'
                    ? 'Back to Outing Lounge'
                    : resultItem.type === 'movie'
                    ? 'Back to Watch Lounge'
                    : 'Back to Game Lounge'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="editorial-card border-terracotta-border p-7 sm:p-8 w-full text-center">
            <div className="w-12 h-12 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta mx-auto mb-5">
              <ThumbsDown size={22} strokeWidth={1.5} />
            </div>
            <span className="editorial-kicker text-terracotta block mb-1">
              Not This One
            </span>
            <h2 className="font-serif font-semibold text-2xl text-ink mb-2">
              Squad Voted Down
            </h2>
            <p className="text-ink-secondary text-sm mb-6 max-w-md mx-auto">
              Not enough yes votes for{' '}
              <span className="text-ink font-medium">{resultItem.name || resultItem.title}</span>.
              Pick another candidate and run it again.
            </p>

            {/* Voting summary */}
            <div className="editorial-card-alt px-4 py-3.5 grid grid-cols-3 divide-x divide-hairline mb-6 text-sm">
              <div>
                <span className="block font-serif text-lg font-semibold text-olive">
                  {finalTallies.yes}
                </span>
                <span className="editorial-kicker">Yes</span>
              </div>
              <div>
                <span className="block font-serif text-lg font-semibold text-terracotta">
                  {finalTallies.no}
                </span>
                <span className="editorial-kicker">No</span>
              </div>
              <div>
                <span className="block font-serif text-lg font-semibold text-ink-secondary">
                  {finalTallies.maybe}
                </span>
                <span className="editorial-kicker">Maybe</span>
              </div>
            </div>

            <button onClick={onClear} className="btn-secondary w-full py-3 text-sm">
              <ArrowLeft size={15} strokeWidth={1.5} />
              {resultItem.type === 'activity'
                ? 'Try Another Activity'
                : resultItem.type === 'outing'
                ? 'Try Another Place'
                : resultItem.type === 'movie'
                ? 'Try Another Movie'
                : 'Try Another Game'}
            </button>
          </div>
        )}
      </div>
    );
  }

  // 2. --- Active Voting State ---
  const countdownRatio = Math.min(1, Math.max(0, timeLeft / 30));
  const isUrgent = timeLeft <= 10;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - countdownRatio);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 max-w-3xl mx-auto w-full animate-fade-in">
      <div className="editorial-card border-hairline-strong w-full overflow-hidden">
        {/* Top Countdown Header — smooth circular ring shifting olive -> terracotta */}
        <div
          className={`border-b px-6 py-4 transition-colors duration-500 ${
            isUrgent
              ? 'bg-terracotta-soft border-terracotta-border'
              : 'bg-olive-soft border-olive-border'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span
                className={isUrgent ? 'unread-dot' : 'live-dot'}
                aria-hidden="true"
              />
              <div>
                <span
                  className={`editorial-kicker block transition-colors duration-500 ${
                    isUrgent ? 'text-terracotta' : 'text-olive'
                  }`}
                >
                  Live 30s Ballot
                </span>
                <p className="text-xs text-ink-secondary mt-0.5">
                  {isUrgent ? 'Final seconds — lock your vote' : 'Everyone gets one tap to decide'}
                </p>
              </div>
            </div>

            <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
              <svg
                className="w-14 h-14 -rotate-90"
                viewBox="0 0 56 56"
                aria-hidden="true"
              >
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--bg-surface)"
                  strokeWidth="4"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke={isUrgent ? 'var(--accent-terracotta)' : 'var(--accent-olive)'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{
                    transition: 'stroke-dashoffset 950ms linear, stroke 400ms ease',
                  }}
                />
              </svg>
              <span
                className={`absolute font-serif font-semibold text-base tabular-nums transition-colors duration-500 ${
                  isUrgent ? 'text-terracotta animate-pulse' : 'text-olive'
                }`}
              >
                {timeLeft}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {/* Proposal Metadata & Headline */}
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="badge-neutral inline-flex items-center gap-1.5">
                  <ProposalIcon type={item?.type} />
                  {item?.type === 'activity'
                    ? 'Activity Switch'
                    : item?.type === 'outing'
                    ? 'Outing Spot'
                    : item?.type === 'movie'
                    ? 'Watch Pick'
                    : 'Game Pick'}
                </span>
              </div>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink leading-snug">
                {item?.type === 'activity'
                  ? `Switch to ${item?.name}?`
                  : item?.type === 'outing'
                  ? `Meet at ${item?.name}?`
                  : item?.type === 'movie'
                  ? `Watch ${item?.title}?`
                  : `Play ${item?.name}?`}
              </h2>
              {item?.desc && (
                <p className="text-ink-secondary text-sm mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              )}
            </div>
          </div>

          {/* Optional map snippet when voting on an outing location (no reliance on photos) */}
          {item?.type === 'outing' && item?.lat && item?.lng && (
            <div className="mb-6">
              <EditorialMapSnippet
                lat={item.lat}
                lng={item.lng}
                label={item.name}
                address={item.desc}
                mapsUrl={item.link}
                heightClass="h-32"
                compact
              />
            </div>
          )}

          {/* Voting Progress Bars */}
          <div className="editorial-card-alt p-4 space-y-3.5 mb-6">
            {/* YES Bar */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-olive flex items-center gap-1.5">
                  <ThumbsUp size={12} strokeWidth={1.5} />
                  Yes ({tallies.yes})
                </span>
                <span className="text-ink-secondary font-mono">{getPercentage(tallies.yes)}%</span>
              </div>
              <div className="h-2 w-full bg-surface rounded-sm overflow-hidden border border-hairline">
                <div
                  className="h-full bg-olive transition-all duration-300"
                  style={{ width: `${getPercentage(tallies.yes)}%` }}
                />
              </div>
            </div>

            {/* NO Bar */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-terracotta flex items-center gap-1.5">
                  <ThumbsDown size={12} strokeWidth={1.5} />
                  No ({tallies.no})
                </span>
                <span className="text-ink-secondary font-mono">{getPercentage(tallies.no)}%</span>
              </div>
              <div className="h-2 w-full bg-surface rounded-sm overflow-hidden border border-hairline">
                <div
                  className="h-full bg-terracotta transition-all duration-300"
                  style={{ width: `${getPercentage(tallies.no)}%` }}
                />
              </div>
            </div>

            {/* MAYBE Bar */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-ink-secondary flex items-center gap-1.5">
                  <HelpCircle size={12} strokeWidth={1.5} />
                  Maybe ({tallies.maybe})
                </span>
                <span className="text-ink-secondary font-mono">{getPercentage(tallies.maybe)}%</span>
              </div>
              <div className="h-2 w-full bg-surface rounded-sm overflow-hidden border border-hairline">
                <div
                  className="h-full bg-ink-muted/60 transition-all duration-300"
                  style={{ width: `${getPercentage(tallies.maybe)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Vote Action Buttons */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <button
              onClick={() => onVote('yes')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-md border font-medium transition-colors text-xs ${
                userVote === 'yes'
                  ? 'bg-olive-soft border-olive text-olive'
                  : 'bg-surface border-hairline text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <ThumbsUp size={16} strokeWidth={1.5} />
              <span>Count Me In</span>
            </button>

            <button
              onClick={() => onVote('no')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-md border font-medium transition-colors text-xs ${
                userVote === 'no'
                  ? 'bg-terracotta-soft border-terracotta text-terracotta'
                  : 'bg-surface border-hairline text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <ThumbsDown size={16} strokeWidth={1.5} />
              <span>Pass</span>
            </button>

            <button
              onClick={() => onVote('maybe')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-md border font-medium transition-colors text-xs ${
                userVote === 'maybe'
                  ? 'bg-surface-alt border-ink text-ink'
                  : 'bg-surface border-hairline text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <HelpCircle size={16} strokeWidth={1.5} />
              <span>Either Way</span>
            </button>
          </div>

          {/* Host controls */}
          {isHost && (
            <div className="text-center pt-3 border-t border-hairline">
              <button
                onClick={onEnd}
                className="text-[11px] text-ink-muted hover:text-terracotta transition-colors uppercase tracking-widest font-semibold"
              >
                End Vote Early
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GameVoting;
