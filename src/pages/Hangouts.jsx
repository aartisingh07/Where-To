import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { hangoutService } from '../services/hangoutService';
import { chatService } from '../services/chatService';
import { handleAvatarError } from '../utils/avatarHelper';
import { toast } from 'react-toastify';
import {
  Users,
  User,
  MapPin,
  Clock,
  Plus,
  X,
  MessageSquare,
  Check,
  Trash2,
  Lock,
  Unlock,
  Calendar,
  UserPlus,
} from 'lucide-react';

const formatRelativeTime = (dateString, nowMs) => {
  if (!dateString) return '';
  const diffMs = nowMs - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(dateString).toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const Hangouts = () => {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Filters
  const [groupFilter, setGroupFilter] = useState('all'); // 'all' | 'duo' | 'group'
  const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'planned' | 'open'
  const [onlyMine, setOnlyMine] = useState(false);

  // Create Post Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupType, setGroupType] = useState('duo');
  const [maxPeople, setMaxPeople] = useState(4);
  const [postMode, setPostMode] = useState('planned');
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Accept Hangout Modal
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [acceptNote, setAcceptNote] = useState('');
  const [accepting, setAccepting] = useState(false);

  // Explicit Chat Relationships map
  const [relationships, setRelationships] = useState({});
  const [requestLoadingId, setRequestLoadingId] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const buildQueryParams = useCallback(() => {
    const params = {};
    if (groupFilter !== 'all') params.groupType = groupFilter;
    if (modeFilter !== 'all') params.postMode = modeFilter;
    if (onlyMine && isAuthenticated) {
      params.mine = 'true';
      params.status = 'all';
    }
    return params;
  }, [groupFilter, modeFilter, onlyMine, isAuthenticated]);

  const fetchPosts = useCallback(async () => {
    try {
      const data = await hangoutService.getPosts(buildQueryParams());
      setPosts(data || []);
    } catch (err) {
      console.error('Failed to load hangouts:', err);
      toast.error('Failed to load hangout requests');
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    let active = true;
    hangoutService
      .getPosts(buildQueryParams())
      .then((data) => {
        if (active) setPosts(data || []);
      })
      .catch((err) => {
        console.error('Failed to load hangouts:', err);
        if (active) toast.error('Failed to load hangout requests');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buildQueryParams]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    let active = true;
    chatService
      .getRelationships()
      .then((data) => {
        if (active && data) setRelationships(data);
      })
      .catch((err) => {
        console.error('Failed to load chat relationships:', err);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Live updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleCreated = (newPost) => {
      setPosts((prev) => {
        if (prev.some((p) => p._id === newPost._id)) return prev;
        if (onlyMine && newPost.author?._id !== user?._id) return prev;
        if (groupFilter !== 'all' && newPost.groupType !== groupFilter) return prev;
        if (modeFilter !== 'all' && newPost.postMode !== modeFilter) return prev;
        return [newPost, ...prev];
      });
    };

    const handleUpdated = (updatedPost) => {
      setPosts((prev) => prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
    };

    const handleDeleted = ({ id }) => {
      setPosts((prev) => prev.filter((p) => p._id !== id));
    };

    const relEvent = user?._id ? `chat-relationship-updated-${user._id}` : null;
    const handleRelationshipUpdate = () => {
      chatService
        .getRelationships()
        .then((data) => {
          if (data) setRelationships(data);
        })
        .catch(() => {});
    };

    socket.on('hangout-created', handleCreated);
    socket.on('hangout-updated', handleUpdated);
    socket.on('hangout-deleted', handleDeleted);
    if (relEvent) {
      socket.on(relEvent, handleRelationshipUpdate);
    }

    return () => {
      socket.off('hangout-created', handleCreated);
      socket.off('hangout-updated', handleUpdated);
      socket.off('hangout-deleted', handleDeleted);
      if (relEvent) {
        socket.off(relEvent, handleRelationshipUpdate);
      }
    };
  }, [socket, onlyMine, groupFilter, modeFilter, user?._id]);

  const resetCreateForm = () => {
    setGroupType('duo');
    setMaxPeople(4);
    setPostMode('planned');
    setTitle('');
    setPlace('');
    setDateTime('');
    setDetails('');
  };

  const handleOpenCreateModal = () => {
    if (!isAuthenticated) {
      toast.info('Please log in to post a hangout request');
      navigate('/login');
      return;
    }
    setShowCreateModal(true);
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (postMode === 'planned' && !place.trim() && !dateTime && !details.trim()) {
      toast.error('Add a place, time, or details—or switch to "Need to Hangout"');
      return;
    }

    try {
      setSubmitting(true);
      await hangoutService.createPost({
        groupType,
        maxPeople: groupType === 'duo' ? 2 : Number(maxPeople) || 5,
        postMode,
        title: title.trim(),
        place: postMode === 'planned' ? place.trim() : '',
        dateTime: postMode === 'planned' && dateTime ? dateTime : null,
        details: details.trim(),
      });
      toast.success('Hangout request posted to everyone!');
      resetCreateForm();
      setShowCreateModal(false);
      fetchPosts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post hangout request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAcceptModal = (post) => {
    if (!isAuthenticated) {
      toast.info('Please log in to accept invitations and message in DMs');
      navigate('/login');
      return;
    }
    setAcceptTarget(post);
    setAcceptNote('');
  };

  const handleConfirmAccept = async (e) => {
    e.preventDefault();
    if (!acceptTarget) return;

    try {
      setAccepting(true);
      const res = await hangoutService.acceptPost(acceptTarget._id, acceptNote.trim());
      if (res.post) {
        setPosts((prev) => prev.map((p) => (p._id === res.post._id ? res.post : p)));
      }
      const targetUserId = res.chatUserId || acceptTarget.author?._id;
      const relStatus = relationships[targetUserId]?.status || 'none';

      setAcceptTarget(null);
      setAcceptNote('');

      if (relStatus === 'accepted') {
        toast.success('Invitation accepted! Opening DM...');
        navigate(`/messages?userId=${targetUserId}`);
      } else {
        toast.success(
          'Hangout invitation accepted! Send or accept a chat request to message in DMs.'
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept invitation');
    } finally {
      setAccepting(false);
    }
  };

  const handleSendChatRequest = async (targetUserId) => {
    if (!targetUserId) return;
    try {
      setRequestLoadingId(targetUserId);
      const created = await chatService.sendRequest(targetUserId);
      setRelationships((prev) => ({
        ...prev,
        [targetUserId]: { status: 'pending_sent', requestId: created._id },
      }));
      toast.success('Chat request sent! Waiting for them to accept.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send chat request');
    } finally {
      setRequestLoadingId(null);
    }
  };

  const handleAcceptChatRequest = async (requestId, targetUserId) => {
    if (!requestId) return;
    try {
      setRequestLoadingId(targetUserId);
      await chatService.handleRequest(requestId, 'accept');
      setRelationships((prev) => ({
        ...prev,
        [targetUserId]: { status: 'accepted', requestId },
      }));
      toast.success('Chat request accepted! You can now discuss in DMs.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept chat request');
    } finally {
      setRequestLoadingId(null);
    }
  };

  const handleRejectChatRequest = async (requestId, targetUserId) => {
    if (!requestId) return;
    try {
      setRequestLoadingId(targetUserId);
      await chatService.handleRequest(requestId, 'reject');
      setRelationships((prev) => {
        const next = { ...prev };
        delete next[targetUserId];
        return next;
      });
      toast.info('Chat request ignored');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to ignore chat request');
    } finally {
      setRequestLoadingId(null);
    }
  };

  const handleToggleStatus = async (post) => {
    const nextStatus = post.status === 'closed' ? 'open' : 'closed';
    try {
      const updated = await hangoutService.updateStatus(post._id, nextStatus);
      setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      toast.success(nextStatus === 'closed' ? 'Hangout post closed' : 'Hangout post reopened');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this hangout post?')) return;
    try {
      await hangoutService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      toast.success('Hangout post deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete post');
    }
  };

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-hairline pb-6 mb-7 animate-fade-in">
          <div>
            <span className="badge-terracotta mb-2.5">Open Bulletin</span>
            <h1 className="font-serif font-semibold text-3xl sm:text-4xl text-ink tracking-tight">
              Open Hangouts
            </h1>
            <p className="text-ink-secondary text-sm mt-1.5 max-w-2xl leading-relaxed">
              Post an open invitation — whether you already picked a spot or just want company — and
              talk through details in DMs once connected.
            </p>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="btn-primary text-sm flex-shrink-0 cursor-pointer self-start md:self-auto"
          >
            <Plus size={16} strokeWidth={1.75} />
            Post Hangout Request
          </button>
        </div>

        {/* Filters */}
        <div className="editorial-card p-4 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="editorial-kicker mr-1">Group</span>
            {[
              { value: 'all', label: 'All' },
              { value: 'duo', label: '2 People' },
              { value: 'group', label: '3+ People' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setGroupFilter(opt.value)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                  groupFilter === opt.value
                    ? 'bg-terracotta-soft text-terracotta border-terracotta-border'
                    : 'bg-surface-alt text-ink-secondary hover:text-ink border-hairline'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="editorial-kicker ml-2 mr-1">Mode</span>
            {[
              { value: 'all', label: 'All' },
              { value: 'planned', label: 'Planned' },
              { value: 'open', label: 'Need to Hangout' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setModeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                  modeFilter === opt.value
                    ? 'bg-olive-soft text-olive border-olive-border'
                    : 'bg-surface-alt text-ink-secondary hover:text-ink border-hairline'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isAuthenticated && (
            <button
              onClick={() => setOnlyMine((prev) => !prev)}
              className={`px-3.5 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                onlyMine
                  ? 'bg-terracotta text-onaccent border-terracotta'
                  : 'bg-surface text-ink-secondary hover:text-ink border-hairline'
              }`}
            >
              {onlyMine ? 'Showing My Posts' : 'My Posts'}
            </button>
          )}
        </div>

        {/* Hangout Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-md bg-surface-alt border border-hairline animate-pulse"
              />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="editorial-card p-12 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-md bg-surface-alt border border-hairline flex items-center justify-center text-ink-muted mx-auto mb-4">
              <Users size={22} strokeWidth={1.5} />
            </div>
            <h3 className="font-serif font-semibold text-ink text-xl mb-1.5">
              No hangout posts yet
            </h3>
            <p className="text-ink-secondary text-sm mb-6">
              Put up the first note on the board and see who is free.
            </p>
            <button onClick={handleOpenCreateModal} className="btn-primary text-sm mx-auto">
              <Plus size={15} strokeWidth={1.75} />
              Create First Hangout
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => {
              const isAuthor = user?._id && post.author?._id === user._id;
              const hasAccepted = Boolean(
                user?._id && post.acceptedBy?.some((a) => a.user?._id === user._id)
              );
              const totalJoined = 1 + (post.acceptedBy?.length || 0);
              const spotsLabel =
                post.groupType === 'duo'
                  ? `2 People (${totalJoined}/2)`
                  : `3+ People (${totalJoined}/${post.maxPeople})`;

              return (
                <div
                  key={post._id}
                  className="editorial-card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    {/* Author Row */}
                    <div className="flex items-center justify-between gap-3 mb-3.5 pb-3 border-b border-hairline">
                      <Link
                        to={isAuthenticated ? `/profile/${post.author?._id}` : '/login'}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <div className="w-10 h-10 rounded-full bg-surface-alt border border-hairline overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {post.author?.avatar ? (
                            <img
                              src={post.author.avatar}
                              alt={post.author.username}
                              className="w-full h-full object-cover"
                              onError={(e) => handleAvatarError(e, post.author?.username)}
                            />
                          ) : (
                            <User size={17} strokeWidth={1.5} className="text-ink-muted" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate group-hover:text-terracotta transition-colors">
                            {post.author?.name || `@${post.author?.username}`}
                          </p>
                          <p className="text-[11px] text-ink-muted truncate">
                            @{post.author?.username} · {formatRelativeTime(post.createdAt, nowTick)}
                          </p>
                        </div>
                      </Link>

                      <span
                        className={`capitalize flex-shrink-0 ${
                          post.status === 'open'
                            ? 'badge-olive'
                            : post.status === 'filled'
                            ? 'badge-terracotta'
                            : 'badge-neutral'
                        }`}
                      >
                        {post.status}
                      </span>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className="badge-terracotta inline-flex items-center gap-1">
                        {post.groupType === 'duo' ? (
                          <User size={11} strokeWidth={1.5} />
                        ) : (
                          <Users size={11} strokeWidth={1.5} />
                        )}
                        {spotsLabel}
                      </span>
                      <span className="badge-neutral">
                        {post.postMode === 'planned' ? 'Planned Meetup' : 'Open to Ideas'}
                      </span>
                    </div>

                    {/* Title & Plan Info */}
                    <h3 className="font-serif font-semibold text-ink text-lg leading-snug mb-2">
                      {post.title ||
                        (post.postMode === 'open' ? 'Looking to hang out' : 'Open Hangout Plan')}
                    </h3>

                    {(post.place || post.dateTime) && (
                      <div className="editorial-card-alt p-3 space-y-1.5 mb-3 text-xs">
                        {post.place && (
                          <p className="text-ink flex items-start gap-2">
                            <MapPin
                              size={13}
                              strokeWidth={1.5}
                              className="text-terracotta mt-0.5 flex-shrink-0"
                            />
                            <span>{post.place}</span>
                          </p>
                        )}
                        {post.dateTime && (
                          <p className="text-ink-secondary flex items-center gap-2">
                            <Clock size={13} strokeWidth={1.5} className="text-olive flex-shrink-0" />
                            <span>
                              {new Date(post.dateTime).toLocaleString([], {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {post.details ? (
                      <p className="text-ink-secondary text-xs leading-relaxed whitespace-pre-wrap">
                        {post.details}
                      </p>
                    ) : post.postMode === 'open' ? (
                      <p className="text-ink-muted text-xs italic">
                        Flexible on details — accept and sort out where and when in DMs.
                      </p>
                    ) : null}

                    {/* Accepted Participants */}
                    {post.acceptedBy && post.acceptedBy.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-hairline">
                        <span className="editorial-kicker block mb-2">
                          Accepted ({post.acceptedBy.length})
                        </span>
                        <div className="space-y-2">
                          {post.acceptedBy.map((entry) => {
                            const entryUserId = entry.user?._id;
                            const entryRel = entryUserId
                              ? relationships[entryUserId] || { status: 'none' }
                              : { status: 'none' };
                            const isBusy = requestLoadingId === entryUserId;

                            return (
                              <div
                                key={entry._id || entryUserId}
                                className="editorial-card-alt p-2.5 text-xs text-ink space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <Link
                                    to={
                                      isAuthenticated && entryUserId
                                        ? `/profile/${entryUserId}`
                                        : '/login'
                                    }
                                    className="font-medium text-ink hover:text-terracotta transition-colors"
                                  >
                                    @{entry.user?.username}
                                  </Link>

                                  {isAuthor && entryUserId && (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {entryRel.status === 'accepted' && (
                                        <button
                                          onClick={() => navigate(`/messages?userId=${entryUserId}`)}
                                          className="btn-olive px-2.5 py-1 text-[11px]"
                                        >
                                          <MessageSquare size={11} strokeWidth={1.5} /> Open DM
                                        </button>
                                      )}
                                      {entryRel.status === 'none' && (
                                        <>
                                          <span className="text-[10px] text-ink-muted">
                                            Not connected
                                          </span>
                                          <button
                                            onClick={() => handleSendChatRequest(entryUserId)}
                                            disabled={isBusy}
                                            className="btn-primary px-2.5 py-1 text-[11px]"
                                          >
                                            <UserPlus size={11} strokeWidth={1.5} />{' '}
                                            {isBusy ? 'Sending...' : 'Send Chat Request'}
                                          </button>
                                        </>
                                      )}
                                      {entryRel.status === 'pending_sent' && (
                                        <span className="badge-neutral">Chat Request Sent</span>
                                      )}
                                      {entryRel.status === 'pending_received' && (
                                        <>
                                          <button
                                            onClick={() =>
                                              handleAcceptChatRequest(
                                                entryRel.requestId,
                                                entryUserId
                                              )
                                            }
                                            disabled={isBusy}
                                            className="btn-olive px-2.5 py-1 text-[11px]"
                                          >
                                            <Check size={11} strokeWidth={1.75} /> Accept Chat
                                          </button>
                                          <button
                                            onClick={() =>
                                              handleRejectChatRequest(
                                                entryRel.requestId,
                                                entryUserId
                                              )
                                            }
                                            disabled={isBusy}
                                            className="btn-secondary px-2 py-1 text-[11px]"
                                          >
                                            Ignore
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {entry.message && (
                                  <p className="text-[11px] text-ink-secondary italic">
                                    &ldquo;{entry.message}&rdquo;
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-hairline flex flex-col gap-2">
                    {isAuthor ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleStatus(post)}
                          className="btn-secondary flex-1 py-2 text-xs"
                        >
                          {post.status === 'closed' ? (
                            <>
                              <Unlock size={13} strokeWidth={1.5} /> Reopen
                            </>
                          ) : (
                            <>
                              <Lock size={13} strokeWidth={1.5} /> Close
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDeletePost(post._id)}
                          className="px-3 py-2 rounded-md bg-terracotta-soft border border-terracotta-border text-terracotta hover:bg-terracotta hover:text-onaccent text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          title="Delete post"
                        >
                          <Trash2 size={13} strokeWidth={1.5} /> Delete
                        </button>
                      </div>
                    ) : hasAccepted ? (
                      (() => {
                        const authorId = post.author?._id;
                        const rel = authorId
                          ? relationships[authorId] || { status: 'none' }
                          : { status: 'none' };
                        const isBusy = requestLoadingId === authorId;

                        if (rel.status === 'accepted') {
                          return (
                            <button
                              onClick={() => navigate(`/messages?userId=${authorId}`)}
                              className="btn-olive w-full py-2.5 text-xs"
                            >
                              <MessageSquare size={14} strokeWidth={1.5} />
                              Accepted · Discuss in DM
                            </button>
                          );
                        }

                        if (rel.status === 'pending_sent') {
                          return (
                            <div className="space-y-1.5">
                              <p className="text-[11px] text-ink-secondary text-center">
                                Hangout accepted · Not connected yet (request pending)
                              </p>
                              <button
                                disabled
                                className="btn-secondary w-full py-2 text-xs opacity-60 cursor-not-allowed"
                              >
                                Chat Request Sent
                              </button>
                            </div>
                          );
                        }

                        if (rel.status === 'pending_received') {
                          return (
                            <div className="space-y-2">
                              <p className="text-[11px] text-terracotta text-center font-medium">
                                @{post.author?.username} sent you a chat request to discuss
                              </p>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleAcceptChatRequest(rel.requestId, authorId)}
                                  disabled={isBusy}
                                  className="btn-olive flex-1 py-2 text-xs"
                                >
                                  <Check size={13} strokeWidth={1.75} /> Accept Chat Request
                                </button>
                                <button
                                  onClick={() => handleRejectChatRequest(rel.requestId, authorId)}
                                  disabled={isBusy}
                                  className="btn-secondary py-2 px-3 text-xs"
                                >
                                  Ignore
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-2">
                            <p className="text-[11px] text-ink-secondary text-center">
                              Hangout accepted · Not connected in DMs yet
                            </p>
                            <button
                              onClick={() => handleSendChatRequest(authorId)}
                              disabled={isBusy}
                              className="btn-primary w-full py-2.5 text-xs"
                            >
                              <UserPlus size={14} strokeWidth={1.5} />
                              {isBusy ? 'Sending...' : 'Send Chat Request to Discuss'}
                            </button>
                          </div>
                        );
                      })()
                    ) : post.status === 'open' ? (
                      <button
                        onClick={() => handleOpenAcceptModal(post)}
                        className="btn-primary w-full py-2.5 text-xs"
                      >
                        <Check size={14} strokeWidth={1.75} />
                        Accept Invitation
                      </button>
                    ) : (
                      <button
                        disabled
                        className="btn-secondary w-full py-2.5 text-xs opacity-60 cursor-not-allowed"
                      >
                        {post.status === 'filled' ? 'Spot Filled' : 'Closed'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Hangout Modal */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="editorial-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-hairline mb-5">
              <div>
                <span className="editorial-kicker block">New Bulletin</span>
                <h3 className="font-serif font-semibold text-xl text-ink">
                  Post Open Hangout Request
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-ink-muted hover:text-ink p-1 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-5">
              {/* Group Size Option */}
              <div>
                <label className="editorial-kicker block mb-2">1. How Many People?</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGroupType('duo')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      groupType === 'duo'
                        ? 'bg-terracotta-soft border-terracotta text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm mb-0.5 text-ink">
                      <User size={15} strokeWidth={1.5} className="text-terracotta" /> 2 People
                    </div>
                    <p className="text-xs text-ink-muted">1-on-1 hangout</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGroupType('group')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      groupType === 'group'
                        ? 'bg-terracotta-soft border-terracotta text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm mb-0.5 text-ink">
                      <Users size={15} strokeWidth={1.5} className="text-terracotta" /> More than 2
                    </div>
                    <p className="text-xs text-ink-muted">Group hangout (3+)</p>
                  </button>
                </div>

                {groupType === 'group' && (
                  <div className="mt-3 flex items-center gap-3">
                    <label className="text-xs text-ink-secondary">Max total people (3–50):</label>
                    <input
                      type="number"
                      min={3}
                      max={50}
                      value={maxPeople}
                      onChange={(e) => setMaxPeople(e.target.value)}
                      className="input-field w-24 py-1.5 px-3 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Post Mode Option */}
              <div>
                <label className="editorial-kicker block mb-2">2. Plan or Spontaneous?</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPostMode('planned')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      postMode === 'planned'
                        ? 'bg-olive-soft border-olive text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm mb-0.5 text-ink">
                      <Calendar size={15} strokeWidth={1.5} className="text-olive" /> Plan Details
                    </div>
                    <p className="text-xs text-ink-muted">Add place, time &amp; notes</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPostMode('open')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      postMode === 'open'
                        ? 'bg-olive-soft border-olive text-ink'
                        : 'bg-surface-alt border-hairline text-ink-secondary hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm mb-0.5 text-ink">
                      <MessageSquare size={15} strokeWidth={1.5} className="text-olive" /> Need to Hangout
                    </div>
                    <p className="text-xs text-ink-muted">Decide place &amp; time in DM</p>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="editorial-kicker block mb-1.5">
                  Title / Headline <span className="text-ink-muted lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder={
                    postMode === 'open'
                      ? 'e.g. Free tonight — anyone want to hang out?'
                      : 'e.g. Evening coffee & board games'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field text-sm py-2.5"
                />
              </div>

              {/* Place & Time for Planned mode */}
              {postMode === 'planned' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="editorial-kicker block mb-1.5">Place / Location</label>
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="e.g. Bandra Bandstand / Cafe..."
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      className="input-field text-sm py-2.5"
                    />
                  </div>
                  <div>
                    <label className="editorial-kicker block mb-1.5">Date &amp; Time</label>
                    <input
                      type="datetime-local"
                      value={dateTime}
                      onChange={(e) => setDateTime(e.target.value)}
                      className="input-field text-sm py-2.5"
                    />
                  </div>
                </div>
              )}

              {/* Other Details */}
              <div>
                <label className="editorial-kicker block mb-1.5">
                  Other Details / Vibe <span className="text-ink-muted lowercase">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Share budget, preferred area, or what you're in the mood for..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="input-field text-sm py-2.5 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary py-2.5 px-4 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2.5 px-5 text-sm cursor-pointer"
                >
                  {submitting ? 'Posting...' : 'Post Hangout'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accept Invitation Modal */}
      {acceptTarget && (
        <div className="modal-backdrop">
          <div className="editorial-card w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-hairline mb-4">
              <h3 className="font-serif font-semibold text-lg text-ink">
                Accept Hangout Invitation
              </h3>
              <button
                onClick={() => setAcceptTarget(null)}
                className="text-ink-muted hover:text-ink p-1 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-ink-secondary text-xs mb-4 leading-relaxed">
              {relationships[acceptTarget.author?._id]?.status === 'accepted' ? (
                <>
                  You are already connected with{' '}
                  <span className="text-olive font-semibold">
                    @{acceptTarget.author?.username}
                  </span>
                  . After accepting, you can message them directly in DMs.
                </>
              ) : (
                <>
                  You aren&apos;t connected with{' '}
                  <span className="text-terracotta font-semibold">
                    @{acceptTarget.author?.username}
                  </span>{' '}
                  in DMs yet. Accepting adds you to this hangout, and either of you can then send
                  and accept a chat request to discuss.
                </>
              )}
            </p>

            <form onSubmit={handleConfirmAccept} className="space-y-4">
              <div>
                <label className="editorial-kicker block mb-1.5">
                  Note for the hangout <span className="text-ink-muted lowercase">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  placeholder="Share when you're free or what vibe you're up for..."
                  value={acceptNote}
                  onChange={(e) => setAcceptNote(e.target.value)}
                  className="input-field text-sm py-2.5 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setAcceptTarget(null)}
                  disabled={accepting}
                  className="btn-secondary py-2 px-4 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={accepting}
                  className="btn-primary py-2 px-5 text-sm cursor-pointer"
                >
                  <Check size={14} strokeWidth={1.75} />
                  {accepting ? 'Accepting...' : 'Accept Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hangouts;
