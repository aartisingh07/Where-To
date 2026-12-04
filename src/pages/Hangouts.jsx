import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { hangoutService } from '../services/hangoutService';
import { chatService } from '../services/chatService';
import { handleAvatarError } from '../utils/avatarHelper';
import { toast } from 'react-toastify';
import {
  FiUsers, FiUser, FiMapPin, FiClock, FiPlus, FiX,
  FiMessageSquare, FiCheck, FiTrash2, FiLock, FiUnlock, FiCalendar, FiUserPlus
} from 'react-icons/fi';

const formatRelativeTime = (dateString) => {
  if (!dateString) return '';
  const diffMs = Date.now() - new Date(dateString).getTime();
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

  // Explicit Chat Relationships map: { [userId]: { status: 'accepted'|'pending_sent'|'pending_received', requestId } }
  const [relationships, setRelationships] = useState({});
  const [requestLoadingId, setRequestLoadingId] = useState(null);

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
      toast.error('Add a place, time, or details—or switch to "Just Need to Hangout"');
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
        toast.success('Hangout invitation accepted! Send or accept a chat request to message in DMs.');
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
    <div className="min-h-screen bg-dark-900 bg-grid pt-24 pb-16 px-4">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <span className="badge-purple mb-2">Open Invitations</span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-white">
              Open <span className="text-gradient">Hangouts</span>
            </h1>
            <p className="text-white/50 text-sm mt-1 max-w-2xl">
              Post an open invite to hang out—with a full plan or just a spontaneous vibe—and discuss directly in DMs when someone accepts.
            </p>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="btn-primary flex items-center justify-center gap-2 text-sm flex-shrink-0 cursor-pointer"
          >
            <FiPlus size={18} />
            Post Hangout Request
          </button>
        </div>

        {/* Filters */}
        <div className="glass-card p-4 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-white/40 font-semibold mr-1">Group:</span>
            {[
              { value: 'all', label: 'All' },
              { value: 'duo', label: '2 People' },
              { value: 'group', label: '3+ People' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setGroupFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  groupFilter === opt.value
                    ? 'bg-primary-500/25 text-primary-300 border border-primary-500/30'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <span className="text-xs text-white/40 font-semibold ml-2 mr-1">Type:</span>
            {[
              { value: 'all', label: 'All' },
              { value: 'planned', label: 'Planned' },
              { value: 'open', label: 'Need to Hangout' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setModeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  modeFilter === opt.value
                    ? 'bg-accent-500/25 text-accent-300 border border-accent-500/30'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isAuthenticated && (
            <button
              onClick={() => setOnlyMine((prev) => !prev)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                onlyMine
                  ? 'bg-primary-500 text-white'
                  : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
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
              <div key={i} className="h-64 skeleton rounded-2xl" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <FiUsers className="mx-auto text-white/20 mb-3" size={40} />
            <h3 className="font-display font-semibold text-white text-lg mb-1">No hangout posts yet</h3>
            <p className="text-white/45 text-sm mb-6">
              Be the first to send an open invitation and plan something fun!
            </p>
            <button onClick={handleOpenCreateModal} className="btn-primary text-sm inline-flex items-center gap-2 cursor-pointer">
              <FiPlus size={16} /> Create First Hangout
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
                  className="glass-card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    {/* Author Row */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <Link
                        to={isAuthenticated ? `/profile/${post.author?._id}` : '/login'}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <div className="w-10 h-10 rounded-full bg-dark-800 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {post.author?.avatar ? (
                            <img
                              src={post.author.avatar}
                              alt={post.author.username}
                              className="w-full h-full object-cover"
                              onError={(e) => handleAvatarError(e, post.author?.username)}
                            />
                          ) : (
                            <FiUser size={18} className="text-white/40" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-primary-300 transition-colors">
                            {post.author?.name || `@${post.author?.username}`}
                          </p>
                          <p className="text-[11px] text-white/40 truncate">
                            @{post.author?.username} · {formatRelativeTime(post.createdAt)}
                          </p>
                        </div>
                      </Link>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize flex-shrink-0 ${
                          post.status === 'open'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                            : post.status === 'filled'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                              : 'bg-white/10 text-white/50 border border-white/10'
                        }`}
                      >
                        {post.status}
                      </span>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className="badge-purple text-[11px] flex items-center gap-1">
                        {post.groupType === 'duo' ? <FiUser size={11} /> : <FiUsers size={11} />}
                        {spotsLabel}
                      </span>
                      <span className="badge-cyan text-[11px]">
                        {post.postMode === 'planned' ? 'Planned Meetup' : 'Need to Hangout'}
                      </span>
                    </div>

                    {/* Title & Plan Info */}
                    <h3 className="font-display font-bold text-white text-base mb-2">
                      {post.title || (post.postMode === 'open' ? 'Looking to hang out!' : 'Open Hangout Plan')}
                    </h3>

                    {(post.place || post.dateTime) && (
                      <div className="space-y-1.5 mb-3 p-3 rounded-xl bg-white/5 border border-white/5 text-xs">
                        {post.place && (
                          <p className="text-white/80 flex items-start gap-2">
                            <FiMapPin size={14} className="text-primary-400 mt-0.5 flex-shrink-0" />
                            <span>{post.place}</span>
                          </p>
                        )}
                        {post.dateTime && (
                          <p className="text-white/70 flex items-center gap-2">
                            <FiClock size={14} className="text-accent-400 flex-shrink-0" />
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
                      <p className="text-white/65 text-xs leading-relaxed whitespace-pre-wrap">
                        {post.details}
                      </p>
                    ) : post.postMode === 'open' ? (
                      <p className="text-white/45 text-xs italic">
                        Open to ideas — accept and message in DM to decide where & when!
                      </p>
                    ) : null}

                    {/* Accepted Participants */}
                    {post.acceptedBy && post.acceptedBy.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-white/5">
                        <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">
                          Accepted ({post.acceptedBy.length})
                        </p>
                        <div className="space-y-2">
                          {post.acceptedBy.map((entry) => {
                            const entryUserId = entry.user?._id;
                            const entryRel = entryUserId ? (relationships[entryUserId] || { status: 'none' }) : { status: 'none' };
                            const isBusy = requestLoadingId === entryUserId;

                            return (
                              <div
                                key={entry._id || entryUserId}
                                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white/80 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <Link
                                    to={isAuthenticated && entryUserId ? `/profile/${entryUserId}` : '/login'}
                                    className="font-semibold text-white hover:text-primary-300 transition-colors"
                                  >
                                    @{entry.user?.username}
                                  </Link>

                                  {isAuthor && entryUserId && (
                                    <div className="flex items-center gap-1.5">
                                      {entryRel.status === 'accepted' && (
                                        <button
                                          onClick={() => navigate(`/messages?userId=${entryUserId}`)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                                        >
                                          <FiMessageSquare size={11} /> Open DM
                                        </button>
                                      )}
                                      {entryRel.status === 'none' && (
                                        <>
                                          <span className="text-[10px] text-white/40">Not connected</span>
                                          <button
                                            onClick={() => handleSendChatRequest(entryUserId)}
                                            disabled={isBusy}
                                            className="px-2.5 py-1 rounded-lg bg-primary-500/20 border border-primary-500/30 text-primary-300 hover:bg-primary-500/30 font-semibold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                          >
                                            <FiUserPlus size={11} /> {isBusy ? 'Sending...' : 'Send Chat Request'}
                                          </button>
                                        </>
                                      )}
                                      {entryRel.status === 'pending_sent' && (
                                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[10px] font-medium">
                                          Chat Request Sent
                                        </span>
                                      )}
                                      {entryRel.status === 'pending_received' && (
                                        <>
                                          <button
                                            onClick={() => handleAcceptChatRequest(entryRel.requestId, entryUserId)}
                                            disabled={isBusy}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/30 font-semibold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                          >
                                            <FiCheck size={11} /> Accept Chat
                                          </button>
                                          <button
                                            onClick={() => handleRejectChatRequest(entryRel.requestId, entryUserId)}
                                            disabled={isBusy}
                                            className="px-2 py-1 rounded-lg bg-red-500/15 border border-red-500/25 text-red-300 hover:bg-red-500/25 text-[11px] cursor-pointer disabled:opacity-50"
                                          >
                                            Ignore
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {entry.message && (
                                  <p className="text-[11px] text-white/55 italic">&ldquo;{entry.message}&rdquo;</p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-white/5 flex flex-col gap-2">
                    {isAuthor ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleStatus(post)}
                          className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/75 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {post.status === 'closed' ? (
                            <><FiUnlock size={13} /> Reopen</>
                          ) : (
                            <><FiLock size={13} /> Close</>
                          )}
                        </button>
                        <button
                          onClick={() => handleDeletePost(post._id)}
                          className="py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          title="Delete post"
                        >
                          <FiTrash2 size={13} /> Delete
                        </button>
                      </div>
                    ) : hasAccepted ? (
                      (() => {
                        const authorId = post.author?._id;
                        const rel = authorId ? (relationships[authorId] || { status: 'none' }) : { status: 'none' };
                        const isBusy = requestLoadingId === authorId;

                        if (rel.status === 'accepted') {
                          return (
                            <button
                              onClick={() => navigate(`/messages?userId=${authorId}`)}
                              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                            >
                              <FiMessageSquare size={14} />
                              Accepted · Discuss in DM
                            </button>
                          );
                        }

                        if (rel.status === 'pending_sent') {
                          return (
                            <div className="space-y-1.5">
                              <p className="text-[11px] text-amber-300/90 text-center">
                                Hangout accepted · Not connected yet (chat request pending)
                              </p>
                              <button
                                disabled
                                className="w-full py-2 px-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300/80 font-semibold text-xs cursor-not-allowed"
                              >
                                Chat Request Sent
                              </button>
                            </div>
                          );
                        }

                        if (rel.status === 'pending_received') {
                          return (
                            <div className="space-y-2">
                              <p className="text-[11px] text-primary-300 text-center">
                                @{post.author?.username} sent you a chat request to discuss
                              </p>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleAcceptChatRequest(rel.requestId, authorId)}
                                  disabled={isBusy}
                                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <FiCheck size={13} /> Accept Chat Request
                                </button>
                                <button
                                  onClick={() => handleRejectChatRequest(rel.requestId, authorId)}
                                  disabled={isBusy}
                                  className="py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 font-semibold text-xs cursor-pointer disabled:opacity-50"
                                >
                                  Ignore
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-2">
                            <p className="text-[11px] text-white/50 text-center">
                              Hangout accepted · Not connected in DMs yet
                            </p>
                            <button
                              onClick={() => handleSendChatRequest(authorId)}
                              disabled={isBusy}
                              className="w-full py-2.5 px-4 rounded-xl bg-primary-500/20 hover:bg-primary-500/30 border border-primary-500/30 text-primary-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                            >
                              <FiUserPlus size={14} />
                              {isBusy ? 'Sending...' : 'Send Chat Request to Discuss'}
                            </button>
                          </div>
                        );
                      })()
                    ) : post.status === 'open' ? (
                      <button
                        onClick={() => handleOpenAcceptModal(post)}
                        className="btn-primary w-full !py-2.5 !px-4 text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FiCheck size={14} />
                        Accept Invitation
                      </button>
                    ) : (
                      <button
                        disabled
                        className="w-full py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 text-white/35 text-xs font-semibold cursor-not-allowed"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-lg p-6 border border-white/10 bg-dark-900 shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-up">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-5">
              <h3 className="font-display font-bold text-lg text-white">Post Open Hangout Request</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-white/40 hover:text-white p-1 cursor-pointer"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-5">
              {/* Group Size Option */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-2">
                  1. How many people?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGroupType('duo')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      groupType === 'duo'
                        ? 'bg-primary-500/20 border-primary-500 text-white'
                        : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm mb-0.5">
                      <FiUser size={15} /> 2 People
                    </div>
                    <p className="text-[11px] opacity-75">1-on-1 hangout</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGroupType('group')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      groupType === 'group'
                        ? 'bg-primary-500/20 border-primary-500 text-white'
                        : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm mb-0.5">
                      <FiUsers size={15} /> More than 2
                    </div>
                    <p className="text-[11px] opacity-75">Group hangout (3+)</p>
                  </button>
                </div>

                {groupType === 'group' && (
                  <div className="mt-3 flex items-center gap-3">
                    <label className="text-xs text-white/60">Max total people (3–50):</label>
                    <input
                      type="number"
                      min={3}
                      max={50}
                      value={maxPeople}
                      onChange={(e) => setMaxPeople(e.target.value)}
                      className="input-field !w-24 !py-1.5 !px-3 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Post Mode Option */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-2">
                  2. Plan or Spontaneous?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPostMode('planned')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      postMode === 'planned'
                        ? 'bg-accent-500/20 border-accent-500 text-white'
                        : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm mb-0.5">
                      <FiCalendar size={15} /> Plan Details
                    </div>
                    <p className="text-[11px] opacity-75">Add place, time & details</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPostMode('open')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      postMode === 'open'
                        ? 'bg-accent-500/20 border-accent-500 text-white'
                        : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm mb-0.5">
                      <FiMessageSquare size={15} /> Need to Hangout
                    </div>
                    <p className="text-[11px] opacity-75">Decide place & time in DM</p>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Title / Headline <span className="text-white/35">(optional)</span>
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
                  className="input-field text-sm !py-2.5"
                />
              </div>

              {/* Place & Time for Planned mode */}
              {postMode === 'planned' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1.5">
                      Place / Location
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="e.g. Bandra Bandstand / Cafe..."
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      className="input-field text-sm !py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1.5">
                      Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={dateTime}
                      onChange={(e) => setDateTime(e.target.value)}
                      className="input-field text-sm !py-2.5"
                    />
                  </div>
                </div>
              )}

              {/* Other Details */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Other Details / Vibe <span className="text-white/35">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Share budget, preferred area, interests, or what you're in the mood for..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="input-field text-sm !py-2.5 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary !py-2.5 !px-4 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary !py-2.5 !px-5 text-sm cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-md p-6 border border-white/10 bg-dark-900 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
              <h3 className="font-display font-bold text-lg text-white">Accept Hangout Invitation</h3>
              <button
                onClick={() => setAcceptTarget(null)}
                className="text-white/40 hover:text-white p-1 cursor-pointer"
              >
                <FiX size={20} />
              </button>
            </div>

            <p className="text-white/65 text-xs mb-4 leading-relaxed">
              {relationships[acceptTarget.author?._id]?.status === 'accepted' ? (
                <>
                  You are already connected with <span className="text-primary-300 font-semibold">@{acceptTarget.author?.username}</span>. After accepting, you can message them directly in DMs.
                </>
              ) : (
                <>
                  You aren&apos;t connected with <span className="text-primary-300 font-semibold">@{acceptTarget.author?.username}</span> in DMs yet. Accepting adds you to this hangout, and either of you can then send and accept a chat request to discuss.
                </>
              )}
            </p>

            <form onSubmit={handleConfirmAccept} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Note for the hangout <span className="text-white/35">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  placeholder="Share when you're free or what vibe you're up for..."
                  value={acceptNote}
                  onChange={(e) => setAcceptNote(e.target.value)}
                  className="input-field text-sm !py-2.5 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAcceptTarget(null)}
                  disabled={accepting}
                  className="btn-secondary !py-2 !px-4 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={accepting}
                  className="btn-primary !py-2 !px-5 text-sm flex items-center gap-2 cursor-pointer"
                >
                  <FiCheck size={14} />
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
