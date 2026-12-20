import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Hash, Copy, Check, ArrowRight, Globe, Lock, Send, Users, X, Ticket } from 'lucide-react';
import { toast } from 'react-toastify';
import { roomService } from '../services/roomService';
import { chatService } from '../services/chatService';

const CreateRoom = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState(() => searchParams.get('name') || '');
  const [purpose, setPurpose] = useState(() => searchParams.get('purpose') || '');
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [invitedMap, setInvitedMap] = useState({});

  const handleCreate = async () => {
    setLoading(true);
    try {
      const room = await roomService.createRoom(name, purpose, isPublic);
      setCreated(room);
      toast.success(`${isPublic ? 'Public' : 'Private'} room ready.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create room');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(created.code);
    setCopied(true);
    toast.success('Code copied.');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEnter = () => {
    navigate(`/room/${created._id}`);
  };

  const fetchFriends = async () => {
    setLoadingFriends(true);
    try {
      const list = await chatService.getAcceptedFriends();
      setFriends(list || []);
    } catch {
      toast.error('Could not load chat friends');
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleOpenInviteModal = () => {
    setShowInviteModal(true);
    fetchFriends();
  };

  const handleSendInvite = async (friendId, friendName) => {
    try {
      await roomService.inviteFriend(created._id, friendId);
      setInvitedMap((prev) => ({ ...prev, [friendId]: true }));
      toast.success(`Room invite sent to @${friendName}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send room invite');
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 pt-24 pb-12 text-left">
      <div className="w-full max-w-md">
        {!created ? (
          <div className="editorial-card p-6 sm:p-8 animate-slide-up">
            <div className="mb-6 pb-4 border-b border-hairline">
              <span className="editorial-kicker block mb-1">New Squad Lobby</span>
              <h1 className="font-serif font-semibold text-2xl text-ink mb-1">Create a room</h1>
              <p className="text-ink-secondary text-xs">
                Get a 6-character ticket code and bring your friends in.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block editorial-kicker mb-1.5">
                  Room Name <span className="font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Friday Night Plans"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block editorial-kicker mb-1.5">
                  What&apos;s the occasion? <span className="font-normal lowercase">(optional)</span>
                </label>
                <textarea
                  placeholder="Weekend coffee, movie pick, late-night drive..."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  maxLength={200}
                  rows={2}
                  className="input-field resize-none text-sm"
                />
                <span className="block text-[11px] text-ink-muted text-right mt-1 font-mono">
                  {purpose.length} / 200
                </span>
              </div>

              <div>
                <label className="block editorial-kicker mb-2">Visibility</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`p-3 rounded-[6px] border text-left transition-colors cursor-pointer ${
                      isPublic
                        ? 'bg-olive-soft border-olive-border text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 font-semibold text-xs">
                      <Globe className={isPublic ? 'text-olive' : 'text-ink-muted'} size={14} strokeWidth={1.5} />
                      <span>Public Lobby</span>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-snug">Listed publicly so people can request to join.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPublic(false)}
                    className={`p-3 rounded-[6px] border text-left transition-colors cursor-pointer ${
                      !isPublic
                        ? 'bg-terracotta-soft border-terracotta-border text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 font-semibold text-xs">
                      <Lock className={!isPublic ? 'text-terracotta' : 'text-ink-muted'} size={14} strokeWidth={1.5} />
                      <span>Private Room</span>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-snug">Hidden from listings. Invite via code or DM.</p>
                  </button>
                </div>
              </div>

              <button
                onClick={handleCreate}
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-sm mt-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                ) : (
                  <>
                    <Hash size={16} strokeWidth={1.5} />
                    Generate Room Ticket
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Ticket-style Room Code Display */
          <div className="editorial-card p-6 sm:p-8 animate-slide-up text-center">
            <div className="inline-flex items-center gap-2 mb-3">
              <Ticket size={16} strokeWidth={1.5} className="text-terracotta" />
              <span className="editorial-kicker">Room Ticket Issued</span>
              <span className={created.isPublic ? 'badge-olive' : 'badge-terracotta'}>
                {created.isPublic ? 'Public' : 'Private'}
              </span>
            </div>

            <h2 className="font-serif font-semibold text-2xl text-ink mb-1">{created.name}</h2>
            <p className="text-ink-secondary text-xs mb-6">
              {created.isPublic
                ? 'Share this code or accept requests from Public Lobbies.'
                : 'Share this ticket code or invite friends directly in DM.'}
            </p>

            {/* Stamp / Ticket Code Box */}
            <div className="editorial-ticket bg-surface-alt p-5 mb-5 relative">
              <p className="editorial-kicker mb-3">Passcode</p>
              <div className="flex items-center justify-center gap-2 mb-3">
                {created.code.split('').map((char, i) => (
                  <div
                    key={i}
                    className="w-10 h-12 rounded-[4px] bg-surface border border-hairline-strong flex items-center justify-center text-xl font-serif font-semibold text-terracotta"
                  >
                    {char}
                  </div>
                ))}
              </div>
              {created.purpose && (
                <p className="text-ink-secondary text-xs italic mt-3 pt-3 border-t border-hairline text-left">
                  &ldquo;{created.purpose}&rdquo;
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex gap-2.5">
                <button
                  onClick={handleCopy}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[6px] border transition-colors text-xs font-semibold cursor-pointer ${
                    copied
                      ? 'bg-olive-soft border-olive-border text-olive'
                      : 'bg-surface-alt border-hairline-strong text-ink hover:bg-surface-hover'
                  }`}
                >
                  {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>

                <button
                  onClick={handleOpenInviteModal}
                  className="btn-olive flex-1 flex items-center justify-center gap-2 !py-2.5 !px-3 text-xs"
                >
                  <Send size={13} strokeWidth={1.5} />
                  Invite in DM
                </button>
              </div>

              <button
                onClick={handleEnter}
                className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3"
              >
                Enter Lobby
                <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invite Friends Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4">
          <div className="editorial-card max-w-sm w-full p-6 animate-scale-in relative text-left">
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-4 right-4 text-ink-muted hover:text-ink transition-colors cursor-pointer"
              aria-label="Close invite modal"
            >
              <X size={18} strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Users className="text-terracotta" size={18} strokeWidth={1.5} />
              <h3 className="font-serif font-semibold text-ink text-lg">Invite Friends via DM</h3>
            </div>
            <p className="text-ink-secondary text-xs mb-4">
              Send a private room ticket to any connected friend.
            </p>

            {loadingFriends ? (
              <div className="py-8 text-center text-ink-muted text-xs">
                <div className="w-5 h-5 border-2 border-hairline-strong border-t-terracotta rounded-full animate-spin mx-auto mb-2" />
                Loading friends...
              </div>
            ) : friends.length === 0 ? (
              <div className="py-6 text-center text-ink-muted text-xs border border-hairline rounded-[6px] bg-surface-alt">
                <p className="mb-1 text-ink">No connected friends yet.</p>
                <p className="text-[11px]">Accept a chat request in Chats first.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {friends.map((friend) => {
                  const isInvited = invitedMap[friend._id];
                  return (
                    <div
                      key={friend._id}
                      className="p-3 rounded-[6px] bg-surface-alt border border-hairline flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-olive-soft border border-olive-border text-olive font-semibold flex items-center justify-center text-xs flex-shrink-0">
                          {friend.username?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink text-xs truncate">
                            {friend.name || friend.username}
                          </p>
                          <p className="text-[11px] text-ink-muted truncate">@{friend.username}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleSendInvite(friend._id, friend.username)}
                        disabled={isInvited}
                        className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                          isInvited
                            ? 'bg-olive-soft text-olive border border-olive-border cursor-not-allowed'
                            : 'btn-primary !py-1.5 !px-3'
                        }`}
                      >
                        {isInvited ? (
                          <><Check size={12} strokeWidth={1.5} /> Sent</>
                        ) : (
                          <><Send size={12} strokeWidth={1.5} /> Invite</>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateRoom;
