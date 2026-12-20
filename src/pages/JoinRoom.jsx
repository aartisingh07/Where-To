import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Hash, ArrowRight, Compass, Lock, Send, X, Check, Search, Ticket } from 'lucide-react';
import { toast } from 'react-toastify';
import { roomService } from '../services/roomService';

const JoinRoom = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('code');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [joiningCode, setJoiningCode] = useState(false);
  const inputs = useRef([]);

  const [publicRooms, setPublicRooms] = useState([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicSearchQuery, setPublicSearchQuery] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [requestRoomId, setRequestRoomId] = useState(null);
  const [requestNote, setRequestNote] = useState('');

  const [activeRooms, setActiveRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const rooms = await roomService.getMyRooms();
        setActiveRooms(rooms || []);
      } catch (err) {
        console.error('Failed to fetch user rooms:', err);
      } finally {
        setLoadingRooms(false);
      }
    };
    fetchRooms();
  }, []);

  const fetchPublicRooms = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const rooms = await roomService.getActiveRooms();
      setPublicRooms(rooms || []);
    } catch (err) {
      console.error('Failed to fetch active rooms:', err);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'public') {
      fetchPublicRooms();
    }
  }, [activeTab, fetchPublicRooms]);

  const handleChange = (index, value) => {
    const v = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!v && !code[index]) return;

    const newCode = [...code];
    newCode[index] = v.slice(-1);
    setCode(newCode);

    if (v && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (code[index]) {
        const newCode = [...code];
        newCode[index] = '';
        setCode(newCode);
      } else if (index > 0) {
        inputs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const newCode = [...code];
    pasted.split('').forEach((char, i) => { newCode[i] = char; });
    setCode(newCode);
    inputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleJoinByCode = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      toast.error('Enter the full 6-digit code');
      return;
    }

    setJoiningCode(true);
    try {
      const room = await roomService.joinRoom(fullCode);
      toast.success(`Joined ${room.name || 'room'}.`);
      navigate(`/room/${room._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code');
      setJoiningCode(false);
    }
  };

  const handleSubmitJoinRequest = async (e) => {
    e.preventDefault();
    if (!requestRoomId) return;

    setSubmittingRequest(true);
    try {
      await roomService.requestJoinRoom(requestRoomId, requestNote);
      toast.success('Join request sent.');
      setRequestRoomId(null);
      setRequestNote('');
      fetchPublicRooms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSelectRecentRoom = async (room) => {
    try {
      if (room.isCurrentMember === false) {
        await roomService.rejoinRoom(room._id);
        toast.success('Rejoined lobby.');
      }
      navigate(`/room/${room._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not rejoin room');
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 pt-24 pb-12 text-left">
      <div className="w-full max-w-lg">
        <div className="editorial-card p-6 sm:p-8 animate-slide-up">
          {/* Header */}
          <div className="mb-6 pb-4 border-b border-hairline flex items-center justify-between">
            <div>
              <span className="editorial-kicker block mb-1">Enter Lobby</span>
              <h1 className="font-serif font-semibold text-2xl text-ink">Join a Room</h1>
            </div>
            <Ticket size={22} strokeWidth={1.5} className="text-terracotta" />
          </div>

          {/* Tab Selector */}
          <div className="flex bg-surface-alt p-1 rounded-[6px] border border-hairline mb-6">
            <button
              onClick={() => setActiveTab('code')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-[4px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-terracotta text-onaccent'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Lock size={13} strokeWidth={1.5} />
              Join with Code
            </button>
            <button
              onClick={() => setActiveTab('public')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-[4px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'public'
                  ? 'bg-terracotta text-onaccent'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Compass size={13} strokeWidth={1.5} />
              Public Lobbies
            </button>
          </div>

          {/* TAB 1: Join with Code */}
          {activeTab === 'code' && (
            <div className="animate-fade-in text-center">
              <p className="text-ink-secondary text-xs mb-5">
                Enter the 6-character ticket code shared by your friend.
              </p>

              <div className="editorial-ticket bg-surface-alt p-4 sm:p-5 mb-6">
                <div className="flex justify-center gap-2" onPaste={handlePaste}>
                  {code.map((char, i) => (
                    <input
                      key={i}
                      ref={(el) => (inputs.current[i] = el)}
                      type="text"
                      inputMode="text"
                      maxLength={1}
                      aria-label={`Room code character ${i + 1}`}
                      value={char}
                      onChange={(e) => handleChange(i, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      className={`w-10 h-12 sm:w-12 sm:h-14 rounded-[4px] text-center text-lg sm:text-xl font-serif font-semibold outline-none transition-colors ${
                        char
                          ? 'bg-surface border border-terracotta text-terracotta'
                          : 'bg-surface border border-hairline-strong text-ink focus:border-terracotta'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={handleJoinByCode}
                disabled={joiningCode || code.join('').length < 6}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-sm"
              >
                {joiningCode ? (
                  <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                ) : (
                  <>
                    <Hash size={15} strokeWidth={1.5} />
                    Enter Room
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </>
                )}
              </button>

              <p className="text-ink-muted text-[11px] mt-3">
                Case-insensitive · Letters and numbers
              </p>
            </div>
          )}

          {/* TAB 2: Public Lobbies */}
          {activeTab === 'public' && (
            <div className="animate-fade-in space-y-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <Search size={14} strokeWidth={1.5} />
                </div>
                <input
                  type="text"
                  value={publicSearchQuery}
                  onChange={(e) => setPublicSearchQuery(e.target.value)}
                  placeholder="Search lobbies by room name or host..."
                  className="input-field !pl-9 !pr-8 text-xs"
                />
                {publicSearchQuery && (
                  <button
                    onClick={() => setPublicSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                )}
              </div>

              {loadingPublic ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <div key={i} className="h-16 skeleton" />)}
                </div>
              ) : publicRooms.length === 0 ? (
                <div className="text-center py-8 bg-surface-alt rounded-[6px] border border-hairline">
                  <Compass className="text-ink-muted mx-auto mb-2" size={24} strokeWidth={1.5} />
                  <p className="text-ink-muted text-xs">No active public lobbies right now.</p>
                </div>
              ) : (() => {
                const filtered = publicRooms.filter((room) => {
                  if (!publicSearchQuery.trim()) return true;
                  const q = publicSearchQuery.toLowerCase().trim();
                  const roomNameMatch = room.name?.toLowerCase().includes(q);
                  const hostName = (room.host?.name || room.host?.username || '').toLowerCase();
                  return roomNameMatch || hostName.includes(q);
                });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-8">
                      <p className="text-ink-muted text-xs mb-2">No lobbies match &ldquo;{publicSearchQuery}&rdquo;</p>
                      <button
                        onClick={() => setPublicSearchQuery('')}
                        className="text-terracotta text-xs font-semibold hover:underline cursor-pointer"
                      >
                        Clear filter
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {filtered.map((room) => {
                      const hostName = room.host?.name || room.host?.username || 'Unknown Host';
                      const myRequest = room.joinRequests?.find(
                        (r) => (r.user?._id || r.user) === user?._id
                      );

                      return (
                        <div
                          key={room._id}
                          className="bg-surface-alt border border-hairline p-4 rounded-[6px] flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="font-serif font-semibold text-ink text-sm truncate">{room.name}</h4>
                            {room.purpose && (
                              <p className="text-[11px] text-ink-secondary italic truncate mt-0.5">
                                {room.purpose}
                              </p>
                            )}
                            <p className="text-[11px] text-ink-muted mt-1 truncate">
                              Hosted by <span className="font-medium text-ink-secondary">{hostName}</span>
                            </p>
                          </div>

                          <div className="flex-shrink-0">
                            {myRequest ? (
                              myRequest.status === 'accepted' ? (
                                <button
                                  onClick={() => navigate(`/room/${room._id}`)}
                                  className="btn-olive !px-3 !py-1.5 text-xs flex items-center gap-1"
                                >
                                  <Check size={13} strokeWidth={1.5} />
                                  Enter
                                </button>
                              ) : myRequest.status === 'pending' ? (
                                <span className="badge-neutral">Pending</span>
                              ) : (
                                <span className="badge-terracotta">Declined</span>
                              )
                            ) : (
                              <button
                                onClick={() => {
                                  setRequestRoomId(room._id);
                                  setRequestNote('');
                                }}
                                className="btn-primary !px-3.5 !py-1.5 text-xs"
                              >
                                Request
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Recent Lobbies */}
          {!loadingRooms && activeRooms.length > 0 && (
            <div className="mt-7 border-t border-hairline pt-5 text-left">
              <div className="flex items-center justify-between mb-3">
                <span className="editorial-kicker">Your Recent Lobbies</span>
                <span className="text-[11px] text-ink-muted">1-click rejoin</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {activeRooms.map((room) => {
                  const isMember = room.isCurrentMember !== false;
                  return (
                    <button
                      key={room._id}
                      onClick={() => handleSelectRecentRoom(room)}
                      className="w-full text-left bg-surface-alt border border-hairline p-3 rounded-[6px] hover:border-hairline-strong transition-colors flex items-center justify-between group cursor-pointer"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <p className="font-serif font-semibold text-ink text-sm truncate">{room.name}</p>
                          {!isMember && <span className="badge-terracotta">Rejoin</span>}
                        </div>
                        <p className="text-ink-muted text-[11px] mt-0.5 font-mono truncate">
                          {room.code} · Host: {room.host?.username || 'You'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-terracotta font-semibold flex-shrink-0">
                        {isMember ? 'Enter' : 'Rejoin'}
                        <ArrowRight size={13} strokeWidth={1.5} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Request Note Dialog */}
      {requestRoomId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
          <div className="editorial-card w-full max-w-sm p-6 animate-scale-in relative text-left">
            <div className="flex items-center justify-between pb-3 border-b border-hairline mb-4">
              <h3 className="font-serif font-semibold text-ink text-base">Request to Join</h3>
              <button
                onClick={() => setRequestRoomId(null)}
                className="text-ink-muted hover:text-ink transition-colors cursor-pointer p-1"
                aria-label="Close request modal"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSubmitJoinRequest} className="space-y-4">
              <div>
                <label className="block editorial-kicker mb-2">
                  Add a quick note <span className="font-normal lowercase">(optional)</span>
                </label>
                <textarea
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Hey, can I tag along for this outing?"
                  rows={3}
                  maxLength={200}
                  className="input-field resize-none text-xs"
                />
                <span className="block text-[10px] text-ink-muted text-right mt-1 font-mono">
                  {requestNote.length} / 200
                </span>
              </div>

              <div className="flex gap-2.5 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setRequestRoomId(null)}
                  className="btn-secondary flex-1 !py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="btn-primary flex-1 !py-2 flex items-center justify-center gap-1.5 text-xs"
                >
                  {submittingRequest ? (
                    <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send size={12} strokeWidth={1.5} />
                      Send Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JoinRoom;
