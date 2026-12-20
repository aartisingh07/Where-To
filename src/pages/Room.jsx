import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Send,
  LogOut,
  Hash,
  Users,
  MessageCircle,
  ExternalLink,
  Clock,
  Trash2,
  Edit2,
  UserPlus,
  Check,
  X,
  Gamepad2,
  Film,
  MapPin,
  BookOpen,
  MessageSquare,
  Calendar,
  Ticket,
  ArrowLeft,
  Target,
  Compass,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { roomService } from '../services/roomService';
import { outingPlanService } from '../services/outingPlanService';
import { chatService } from '../services/chatService';
import GameList from '../components/games/GameList';
import GameVoting from '../components/games/GameVoting';
import WatchLounge from '../components/movies/WatchLounge';
import StudyLounge from '../components/study/StudyLounge';
import OutingLounge from '../components/outing/OutingLounge';
import ChatLounge from '../components/chat/ChatLounge';

// ─── Activity Selector ──────────────────────────────────────────
// `emoji` retained for outgoing vote payload compatibility
const activities = [
  { id: 'game', emoji: '🎮', label: 'Play a Game', desc: 'Pick and vote on browser games' },
  { id: 'watch', emoji: '🎬', label: 'Watch Something', desc: 'Find movies or shows to watch' },
  { id: 'outing', emoji: '📍', label: 'Plan an Outing', desc: 'Find a spot everyone can go to' },
  { id: 'study', emoji: '📚', label: 'Study Together', desc: 'Shared Pomodoro + to-do lists' },
  { id: 'chat', emoji: '💬', label: 'Just Chat', desc: 'Hang out and talk' },
];

const ActivityIcon = ({ id, size = 20 }) => {
  const props = { size, strokeWidth: 1.5 };
  switch (id) {
    case 'game':
      return <Gamepad2 {...props} />;
    case 'watch':
      return <Film {...props} />;
    case 'outing':
      return <MapPin {...props} />;
    case 'study':
      return <BookOpen {...props} />;
    default:
      return <MessageSquare {...props} />;
  }
};

const ActivitySelector = ({ currentActivity, onSelect }) => (
  <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 w-full animate-fade-in">
    <span className="editorial-kicker mb-2 text-center">
      Propose an activity to the squad
    </span>
    <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-2 text-center">
      What are we doing tonight?
    </h2>
    <p className="text-ink-secondary text-sm mb-7 text-center max-w-md">
      Pick an activity to kick off a quick vote — everyone gets 30 seconds to weigh in.
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full max-w-2xl">
      {activities.map((act, index) => {
        const isActive = currentActivity === act.id;
        return (
          <button
            key={act.id}
            onClick={() => onSelect(act.id)}
            className={`editorial-card-hover p-5 text-left transition-all cursor-pointer flex flex-col justify-between ${
              isActive ? 'border-terracotta bg-terracotta-soft' : ''
            } ${index === 0 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
          >
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div
                  className={`w-9 h-9 rounded-md border flex items-center justify-center ${
                    isActive
                      ? 'bg-terracotta text-onaccent border-terracotta'
                      : 'bg-surface-alt text-terracotta border-hairline'
                  }`}
                >
                  <ActivityIcon id={act.id} size={18} />
                </div>
                <span className="editorial-kicker">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <p className="font-serif font-semibold text-ink text-base mb-1">{act.label}</p>
              <p className="text-ink-secondary text-xs leading-relaxed">{act.desc}</p>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

// ─── Activity Panels (Phase 4–6 placeholders) ──────────────────
const ComingSoon = ({ activity }) => {
  const act = activities.find((a) => a.id === activity);
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-14 h-14 rounded-md bg-surface-alt border border-hairline flex items-center justify-center text-terracotta mb-4">
        <ActivityIcon id={activity} size={26} />
      </div>
      <h3 className="font-serif font-semibold text-xl text-ink mb-2">{act?.label}</h3>
      <p className="text-ink-secondary text-sm mb-4">This lounge is still being drafted.</p>
      <span className="badge-neutral">Coming soon</span>
    </div>
  );
};

// ─── Main Room Page ────────────────────────────────────────────
const Room = () => {
  const { roomId: id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [activity, setActivity] = useState('none');
  const [loading, setLoading] = useState(true);
  const [mobileTab, setMobileTab] = useState('activity'); // 'activity' | 'chat' | 'members'

  // Voting States
  const [activeVote, setActiveVote] = useState(null);
  const [myVote, setMyVote] = useState(null);
  const [voteTallies, setVoteTallies] = useState({ yes: 0, no: 0, maybe: 0 });
  const [voteResult, setVoteResult] = useState(null);

  // Outing Plan State
  const [scheduledPlan, setScheduledPlan] = useState(null);

  // Message Edit State
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingText, setEditingText] = useState('');

  // Clock tick for edit-window & countdown freshness
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Chat Relationships State
  const [relationships, setRelationships] = useState({});

  // DM Invite Modal State
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [invitedMap, setInvitedMap] = useState({});

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleOpenInviteModal = async () => {
    setShowInviteModal(true);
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

  const handleSendInvite = async (friendId, friendName) => {
    try {
      await roomService.inviteFriend(id, friendId);
      setInvitedMap((prev) => ({ ...prev, [friendId]: true }));
      toast.success(`Invite sent to @${friendName} in DM!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send room invite');
    }
  };

  // Load chat relationships
  useEffect(() => {
    const fetchRelationships = async () => {
      try {
        const data = await chatService.getRelationships();
        setRelationships(data);
      } catch (err) {
        console.error('Failed to fetch relationships:', err);
      }
    };
    if (user) {
      fetchRelationships();
    }
  }, [user]);

  const messagesEndRef = useRef(null);

  const isHost = room?.host?._id === user?._id || room?.host === user?._id;

  const fetchRoomPlan = useCallback(async () => {
    if (!id) return;
    try {
      const plan = await outingPlanService.getPlanForRoom(id);
      setScheduledPlan(plan);
    } catch (err) {
      console.error('Failed to fetch room plan:', err);
    }
  }, [id]);

  const handlePlanScheduled = useCallback(async () => {
    await fetchRoomPlan();
    socket?.emit('plan-scheduled', { roomId: id });
  }, [fetchRoomPlan, socket, id]);

  useEffect(() => {
    fetchRoomPlan();
  }, [fetchRoomPlan]);

  const getCountdownString = (dateTimeString) => {
    const diff = new Date(dateTimeString).getTime() - nowMs;
    if (diff <= 0) return 'Happening now!';

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h left`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m left`;
    } else {
      return `${minutes}m left`;
    }
  };

  const handleDeleteRoom = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete this room? This will kick everyone out and delete all room data.'
      )
    )
      return;
    try {
      await roomService.deleteRoom(id);
      socket?.emit('delete-room', { roomId: id });
      toast.success('Room deleted successfully', { toastId: 'room-deleted-success-toast' });
      navigate('/');
    } catch {
      toast.error('Failed to delete room', { toastId: 'room-deleted-error-toast' });
    }
  };

  const handleRespondRequest = async (requestId, action) => {
    try {
      const response = await roomService.respondJoinRequest(id, requestId, action);
      setRoom(response.room);
      toast.success(`Request ${action}ed successfully`);
    } catch (err) {
      console.error('Failed to respond to request:', err);
      toast.error('Could not process join request');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Are you sure you want to remove this person from the room?')) return;
    try {
      const response = await roomService.removeMember(id, memberId);
      setRoom(response.room);
      socket?.emit('kick-user', { roomId: id, userId: memberId });
      toast.success('Member removed successfully');
    } catch (err) {
      console.error('Failed to remove member:', err);
      toast.error(err.response?.data?.message || 'Could not remove member');
    }
  };

  // Load room data
  useEffect(() => {
    const load = async () => {
      try {
        const [roomData, msgs] = await Promise.all([
          roomService.getRoom(id),
          roomService.getMessages(id),
        ]);
        setRoom(roomData);
        setMessages(msgs);
        setActivity(roomData.activity);
        setLoading(false);
      } catch {
        toast.error('Room not found or expired');
        navigate('/');
      }
    };
    load();
  }, [id, navigate]);

  // Socket events
  useEffect(() => {
    if (!socket || !room) return;

    const joinRoomSocket = () => {
      socket.emit('join-room', { roomId: id });
    };

    if (socket.connected) {
      joinRoomSocket();
    }

    socket.on('connect', joinRoomSocket);

    socket.on('new-message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('message-updated', ({ messageId, content, isEdited }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, content, isEdited } : m))
      );
    });

    socket.on('message-deleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    });

    socket.on('room-users-update', (users) => {
      setOnlineUsers(users);
    });

    socket.on('user-kicked', ({ userId }) => {
      if (userId === user?._id) {
        socket.emit('leave-room', { roomId: id });
        toast.info('You have been removed from this room by the host.', {
          toastId: 'user-kicked-toast',
        });
        navigate('/join-room');
      } else {
        roomService.getRoom(id).then(setRoom).catch(console.error);
      }
    });

    socket.on('room-deleted', () => {
      if (isHost) return;
      toast.info('This room has been deleted by the host.', { toastId: 'room-deleted-toast' });
      navigate('/');
    });

    socket.on('activity-changed', ({ activity: newActivity }) => {
      setActivity(newActivity);
      setActiveVote(null);
      setVoteResult(null);
    });

    socket.on('vote-started', ({ item, endTime, votes, tallies, isRestored }) => {
      setActiveVote({ item, endTime });
      setVoteTallies(tallies || { yes: 0, no: 0, maybe: 0 });
      if (votes && user?._id && votes[user._id]) {
        setMyVote(votes[user._id]);
      } else {
        setMyVote(null);
      }
      setVoteResult(null);
      if (!isRestored) {
        toast.info(`Vote started: ${item.name || item.title}`, {
          toastId: `vote-started-${item.id || item.name}`,
        });
      }
    });

    socket.on('vote-update', ({ votes, tallies }) => {
      setVoteTallies(tallies);
      if (votes && user?._id && votes[user._id]) {
        setMyVote(votes[user._id]);
      }
    });

    socket.on('vote-result', async (result) => {
      setActiveVote(null);
      setVoteResult(result);
      if (result.result === 'approved') {
        toast.success(`Passed: ${result.item.name || result.item.title}`, {
          toastId: `vote-passed-${result.item.id || result.item.name}`,
        });
        if (result.item?.type === 'activity' && isHost) {
          try {
            await roomService.setActivity(id, result.item.id);
            socket.emit('set-activity', { roomId: id, activity: result.item.id });
          } catch (err) {
            const errorMsg =
              err.response?.data?.message || err.message || 'Failed to set proposed activity';
            toast.error(`Failed to set proposed activity: ${errorMsg}`);
            console.error('API Error in vote-result transition:', err);
          }
        }
      } else {
        toast.error(`Voted down: ${result.item.name || result.item.title}`, {
          toastId: `vote-rejected-${result.item.id || result.item.name}`,
        });
      }
    });

    socket.on('outing-plan-scheduled', () => {
      fetchRoomPlan();
    });

    socket.on('outing-plan-cancelled', () => {
      setScheduledPlan(null);
      toast.info('The upcoming outing plan has been cancelled by the host.', {
        toastId: 'plan-cancelled-toast',
      });
    });

    socket.on(`chat-relationship-updated-${user?._id}`, ({ otherUserId, status, requestId }) => {
      setRelationships((prev) => ({
        ...prev,
        [otherUserId]: {
          status,
          requestId: requestId || prev[otherUserId]?.requestId,
        },
      }));
    });

    return () => {
      socket.emit('leave-room', { roomId: id });
      socket.off('connect', joinRoomSocket);
      socket.off('new-message');
      socket.off('message-updated');
      socket.off('message-deleted');
      socket.off('room-users-update');
      socket.off('user-kicked');
      socket.off('room-deleted');
      socket.off('activity-changed');
      socket.off('vote-started');
      socket.off('vote-update');
      socket.off('vote-result');
      socket.off('outing-plan-scheduled');
      socket.off('outing-plan-cancelled');
      socket.off(`chat-relationship-updated-${user?._id}`);
    };
  }, [socket, connected, room, id, user?._id, fetchRoomPlan, isHost, navigate]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendChatRequest = async (receiverId, receiverName) => {
    try {
      const response = await chatService.sendRequest(receiverId);
      setRelationships((prev) => ({
        ...prev,
        [receiverId.toString()]: {
          status: 'pending_sent',
          requestId: response._id,
        },
      }));
      toast.success(`Chat request sent to ${receiverName}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send chat request');
    }
  };

  const handleAcceptChatRequest = async (requestId, senderId, senderName) => {
    try {
      await chatService.handleRequest(requestId, 'accept');
      setRelationships((prev) => ({
        ...prev,
        [senderId.toString()]: {
          status: 'accepted',
          requestId,
        },
      }));
      toast.success(`Accepted chat request from ${senderName}!`);
    } catch {
      toast.error('Failed to accept chat request');
    }
  };

  const renderChatRequestButton = (senderId, senderName) => {
    if (!senderId || senderId.toString() === user?._id?.toString()) return null;

    const rel = relationships[senderId.toString()];
    const status = rel?.status || 'none';
    const requestId = rel?.requestId;

    if (status === 'accepted') {
      return null;
    }

    if (status === 'pending_sent') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] text-ink-muted bg-surface-alt border border-hairline px-2 py-0.5 rounded-sm font-sans">
          <Clock size={9} strokeWidth={1.5} />
          Requested
        </span>
      );
    }

    if (status === 'pending_received') {
      return (
        <button
          onClick={() => handleAcceptChatRequest(requestId, senderId, senderName)}
          className="inline-flex items-center gap-1 text-[10px] text-olive bg-olive-soft border border-olive-border px-2 py-0.5 rounded-sm hover:bg-olive hover:text-onaccent transition-colors font-sans cursor-pointer font-medium"
        >
          <Check size={9} strokeWidth={1.75} />
          Accept
        </button>
      );
    }

    return (
      <button
        onClick={() => handleSendChatRequest(senderId, senderName)}
        className="inline-flex items-center gap-1 text-[10px] text-terracotta bg-terracotta-soft border border-terracotta-border px-2 py-0.5 rounded-sm hover:bg-terracotta hover:text-onaccent transition-colors font-sans cursor-pointer font-medium"
      >
        <UserPlus size={9} strokeWidth={1.5} />
        Connect
      </button>
    );
  };

  const sendMessage = () => {
    if (!messageInput.trim() || !socket) return;
    socket.emit('send-message', { roomId: id, content: messageInput.trim() });
    setMessageInput('');
  };

  const handleStartEdit = (msgId, content) => {
    setEditingMessageId(msgId);
    setEditingText(content);
  };

  const handleSaveEdit = (msgId) => {
    if (!editingText.trim() || !socket) return;
    socket.emit('edit-message', { roomId: id, messageId: msgId, content: editingText.trim() });
    setEditingMessageId(null);
  };

  const handleDeleteMsg = (msgId) => {
    if (!window.confirm('Are you sure you want to delete this message?') || !socket) return;
    socket.emit('delete-message', { roomId: id, messageId: msgId });
  };

  const handlePropose = (item) => {
    if (!socket) return;
    socket.emit('start-vote', { roomId: id, item });
  };

  const handleProposeActivity = (activityId) => {
    if (!socket) return;
    const act = activities.find((a) => a.id === activityId);
    if (!act) return;
    socket.emit('start-vote', {
      roomId: id,
      item: {
        type: 'activity',
        id: activityId,
        name: act.label,
        emoji: act.emoji,
        desc: act.desc,
      },
    });
  };

  const handleVote = (vote) => {
    if (!socket) return;
    socket.emit('cast-vote', { roomId: id, vote });
    setMyVote(vote);
  };

  const handleEndVote = () => {
    if (!socket) return;
    socket.emit('end-vote', { roomId: id });
  };

  const handleClearVoteResult = () => {
    setVoteResult(null);
  };

  const handleSetActivity = async (newActivity) => {
    try {
      await roomService.setActivity(id, newActivity);
      socket?.emit('set-activity', { roomId: id, activity: newActivity });
      setActivity(newActivity);
    } catch {
      toast.error('Could not change activity');
    }
  };

  const handleCancelPlan = async () => {
    if (
      !window.confirm(
        'Are you sure you want to cancel this outing plan? This will notify all room participants.'
      )
    )
      return;
    try {
      await outingPlanService.deletePlan(scheduledPlan._id);
      toast.success('Outing plan cancelled successfully');
      setScheduledPlan(null);
    } catch (err) {
      const errorMsg =
        err.response?.data?.message || err.message || 'Failed to cancel outing plan';
      toast.error(`Failed to cancel outing plan: ${errorMsg}`);
    }
  };

  const handleLeave = async () => {
    try {
      socket?.emit('leave-room', { roomId: id });
      await roomService.leaveRoom(id);
      navigate('/');
      toast.info('Left the room');
    } catch {
      navigate('/');
    }
  };

  const handleCopyCode = () => {
    if (!room?.code) return;
    navigator.clipboard?.writeText(room.code);
    toast.success(`Room code ${room.code} copied`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin mx-auto mb-3" />
          <p className="text-ink-muted text-sm">Opening lobby...</p>
        </div>
      </div>
    );
  }

  const allMembers = room?.members || [];
  const waitingForFriends = allMembers.length <= 1;

  return (
    <div className="h-screen bg-canvas flex flex-col overflow-hidden pt-16">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-hairline bg-surface flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center flex-shrink-0">
            <Hash className="text-terracotta" size={16} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-serif font-semibold text-ink text-base truncate">{room?.name}</p>
              {room?.purpose && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 badge-neutral max-w-xs truncate"
                  title={`Purpose: ${room.purpose}`}
                >
                  <Target size={10} strokeWidth={1.5} className="text-terracotta flex-shrink-0" />
                  <span className="truncate">{room.purpose}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2.5 text-ink-muted text-xs mt-0.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-olive" />
                {onlineUsers.length} {onlineUsers.length === 1 ? 'person' : 'people'} here
              </span>
              {room?.purpose && (
                <span className="sm:hidden inline-flex items-center gap-1 text-[11px] text-ink-secondary truncate max-w-[170px]">
                  · {room.purpose}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Ticket/Stamp 6-character room code */}
          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy 6-character room code"
            className="editorial-ticket px-2.5 py-1 flex items-center gap-1.5 hover:border-terracotta transition-colors cursor-pointer"
          >
            <Ticket size={13} strokeWidth={1.5} className="text-terracotta" />
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-ink uppercase">
              {room?.code}
            </span>
          </button>

          {/* Invite Friends Button (Host Only) */}
          {isHost && (
            <button
              onClick={handleOpenInviteModal}
              className="btn-secondary px-2.5 py-1.5 text-xs border-olive-border text-olive hover:bg-olive-soft"
              title="Invite chat friends to room"
            >
              <Send size={13} strokeWidth={1.5} />
              <span className="hidden sm:inline">Invite Friends</span>
            </button>
          )}

          {/* Mobile toggles */}
          <button
            onClick={() => setMobileTab(mobileTab === 'members' ? 'activity' : 'members')}
            className={`lg:hidden w-8 h-8 rounded-md border flex items-center justify-center transition-colors ${
              mobileTab === 'members'
                ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
            }`}
            title="Toggle Members"
            aria-label="Toggle Members"
          >
            <Users size={15} strokeWidth={1.5} />
          </button>
          <button
            onClick={() => setMobileTab(mobileTab === 'chat' ? 'activity' : 'chat')}
            className={`lg:hidden w-8 h-8 rounded-md border flex items-center justify-center transition-colors ${
              mobileTab === 'chat'
                ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink'
            }`}
            title="Toggle Chat"
            aria-label="Toggle Chat"
          >
            <MessageCircle size={15} strokeWidth={1.5} />
          </button>

          {/* Activity reset */}
          {isHost && activity !== 'none' && (
            <button
              onClick={() => handleSetActivity('none')}
              className="hidden md:inline-flex items-center gap-1 text-ink-secondary hover:text-ink text-xs px-2.5 py-1.5 rounded-md hover:bg-surface-alt transition-colors"
            >
              <ArrowLeft size={13} strokeWidth={1.5} />
              Change activity
            </button>
          )}

          {isHost && (
            <button
              onClick={handleDeleteRoom}
              className="hidden sm:inline-flex items-center gap-1 text-terracotta hover:bg-terracotta-soft text-xs px-2.5 py-1.5 rounded-md border border-terracotta-border transition-colors font-medium"
            >
              Delete Room
            </button>
          )}

          <button
            onClick={handleLeave}
            className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-terracotta text-xs px-2.5 py-1.5 rounded-md hover:bg-terracotta-soft transition-colors"
            title="Leave room"
          >
            <LogOut size={14} strokeWidth={1.5} />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Tab Bar (< lg screens) */}
      <div className="lg:hidden flex items-center border-b border-hairline bg-surface-alt px-2 py-1.5 flex-shrink-0 gap-1.5">
        <button
          onClick={() => setMobileTab('activity')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-colors flex-1 ${
            mobileTab === 'activity'
              ? 'bg-surface border border-hairline text-terracotta'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Compass size={14} strokeWidth={1.5} />
          <span>Activity</span>
        </button>
        <button
          onClick={() => setMobileTab('chat')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-colors flex-1 ${
            mobileTab === 'chat'
              ? 'bg-surface border border-hairline text-terracotta'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <MessageCircle size={14} strokeWidth={1.5} />
          <span>Chat</span>
        </button>
        <button
          onClick={() => setMobileTab('members')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-colors flex-1 ${
            mobileTab === 'members'
              ? 'bg-surface border border-hairline text-terracotta'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Users size={14} strokeWidth={1.5} />
          <span>Squad ({allMembers.length})</span>
        </button>
      </div>

      {/* Main layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Members sidebar */}
        <div
          className={`${
            mobileTab === 'members' ? 'flex w-full' : 'hidden'
          } lg:flex flex-col lg:w-60 border-r border-hairline bg-surface-alt/60 flex-shrink-0`}
        >
          <div className="px-4 py-3.5 border-b border-hairline flex items-center justify-between">
            <span className="editorial-kicker">Squad · {allMembers.length}</span>
            {isHost && activity !== 'none' && (
              <button
                onClick={() => handleSetActivity('none')}
                className="md:hidden text-[11px] text-terracotta hover:underline"
              >
                Switch activity
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {allMembers.map((member) => {
              const memberId = member._id || member;
              const memberUsername = member.username || memberId;
              const isOnline = onlineUsers.some((u) => u.userId === memberId);
              const isRoomHost = memberId === (room?.host?._id || room?.host);

              return (
                <div
                  key={memberId}
                  className="flex items-center justify-between gap-1 group/member rounded-md hover:bg-surface transition-colors px-1"
                >
                  <Link
                    to={`/profile/${memberId}`}
                    className="flex-1 flex items-center gap-2.5 px-1.5 py-2 cursor-pointer min-w-0"
                  >
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-serif font-semibold ${
                          isRoomHost
                            ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                            : 'bg-olive-soft border-olive-border text-olive'
                        }`}
                      >
                        {memberUsername[0]?.toUpperCase()}
                      </div>
                      <div
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-surface ${
                          isOnline ? 'bg-olive' : 'bg-hairline-strong'
                        }`}
                        title={isOnline ? 'Online' : 'Offline'}
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-ink text-xs font-medium truncate">{memberUsername}</p>
                      <p className="text-[10px] text-ink-muted">
                        {isRoomHost ? 'Host' : isOnline ? 'In room' : 'Away'}
                      </p>
                    </div>
                  </Link>

                  {isHost && !isRoomHost && (
                    <button
                      onClick={() => handleRemoveMember(memberId)}
                      className="opacity-0 group-hover/member:opacity-100 p-1 rounded-sm text-ink-muted hover:text-terracotta hover:bg-terracotta-soft transition-all cursor-pointer flex-shrink-0 mr-1"
                      title="Remove member"
                      aria-label={`Remove ${memberUsername}`}
                    >
                      <X size={13} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              );
            })}

            {/* Clear "Waiting for friends" state when alone in the lobby */}
            {waitingForFriends && (
              <div className="mt-4 editorial-card p-3.5 text-left border-dashed">
                <div className="flex items-center gap-2 mb-1.5 text-terracotta">
                  <Clock size={13} strokeWidth={1.5} />
                  <span className="editorial-kicker text-terracotta">Waiting for friends</span>
                </div>
                <p className="text-ink-secondary text-xs leading-relaxed mb-3">
                  Share the ticket code above so your friends can join this lobby.
                </p>
                <div className="editorial-ticket px-2.5 py-2 text-center mb-2.5">
                  <span className="font-mono text-sm font-semibold tracking-[0.22em] text-ink uppercase">
                    {room?.code}
                  </span>
                </div>
                {isHost && (
                  <button
                    onClick={handleOpenInviteModal}
                    className="btn-secondary w-full py-1.5 text-xs"
                  >
                    <Send size={12} strokeWidth={1.5} />
                    Invite via DM
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Join Requests (Host only) */}
          {isHost &&
            room?.joinRequests &&
            room.joinRequests.filter((r) => r.status === 'pending').length > 0 && (
              <div className="p-3 border-t border-hairline bg-surface flex-shrink-0">
                <span className="editorial-kicker block mb-2.5">
                  Join Requests ({room.joinRequests.filter((r) => r.status === 'pending').length})
                </span>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {room.joinRequests
                    .filter((r) => r.status === 'pending')
                    .map((req) => (
                      <div key={req._id} className="editorial-card-alt p-2.5 text-xs text-left">
                        <p className="font-medium text-ink truncate">
                          {req.user?.name || req.user?.username || 'User'}
                        </p>
                        {req.note && (
                          <p className="text-ink-secondary text-[11px] italic mt-1 leading-normal whitespace-pre-wrap">
                            &ldquo;{req.note}&rdquo;
                          </p>
                        )}
                        <div className="flex gap-1.5 mt-2.5">
                          <button
                            onClick={() => handleRespondRequest(req._id, 'accept')}
                            className="btn-olive flex-1 py-1 text-[11px]"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRespondRequest(req._id, 'reject')}
                            className="btn-secondary flex-1 py-1 text-[11px]"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
        </div>

        {/* Center / Activity Pane */}
        <div
          className={`${
            mobileTab === 'activity' ? 'flex w-full' : 'hidden'
          } lg:flex flex-1 flex-col min-w-0 overflow-y-auto bg-canvas`}
        >
          {scheduledPlan && (
            <div className="bg-olive-soft border-b border-olive-border px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fade-in">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-surface border border-olive-border flex items-center justify-center text-olive flex-shrink-0 mt-0.5">
                  <Calendar size={15} strokeWidth={1.5} />
                </div>
                <div className="text-left">
                  <span className="editorial-kicker text-olive block">Locked Outing</span>
                  <h4 className="font-serif text-sm font-semibold text-ink mt-0.5">
                    {scheduledPlan.placeName} &middot;{' '}
                    <span className="font-sans font-normal text-xs text-ink-secondary">
                      {new Date(scheduledPlan.dateTime).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </h4>
                  {scheduledPlan.address && (
                    <p className="text-xs text-ink-secondary truncate max-w-lg mt-0.5 flex items-center gap-1">
                      <MapPin size={11} strokeWidth={1.5} className="text-olive flex-shrink-0" />
                      <span className="truncate">{scheduledPlan.address}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2.5 flex-shrink-0 flex-wrap">
                <span className="badge-olive font-mono">
                  <Clock size={11} strokeWidth={1.5} />
                  {getCountdownString(scheduledPlan.dateTime)}
                </span>
                {scheduledPlan.mapsLink && (
                  <a
                    href={scheduledPlan.mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Directions
                    <ExternalLink size={11} strokeWidth={1.5} />
                  </a>
                )}
                {(scheduledPlan.creator === user?._id ||
                  scheduledPlan.creator?._id === user?._id) && (
                  <button
                    onClick={handleCancelPlan}
                    className="text-xs text-terracotta hover:bg-terracotta-soft border border-terracotta-border px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer"
                  >
                    Cancel Outing
                  </button>
                )}
              </div>
            </div>
          )}

          {activity === 'none' &&
            (activeVote || voteResult ? (
              <GameVoting
                activeVote={activeVote}
                tallies={voteTallies}
                userVote={myVote}
                onVote={handleVote}
                isHost={isHost}
                onEnd={handleEndVote}
                voteResult={voteResult}
                onClear={handleClearVoteResult}
                onPlanScheduled={handlePlanScheduled}
              />
            ) : (
              <ActivitySelector currentActivity={activity} onSelect={handleProposeActivity} />
            ))}
          {activity === 'game' &&
            (activeVote || voteResult ? (
              <GameVoting
                activeVote={activeVote}
                tallies={voteTallies}
                userVote={myVote}
                onVote={handleVote}
                isHost={isHost}
                onEnd={handleEndVote}
                voteResult={voteResult}
                onClear={handleClearVoteResult}
                onPlanScheduled={handlePlanScheduled}
              />
            ) : (
              <GameList onPropose={handlePropose} />
            ))}
          {activity === 'watch' &&
            (activeVote || voteResult ? (
              <GameVoting
                activeVote={activeVote}
                tallies={voteTallies}
                userVote={myVote}
                onVote={handleVote}
                isHost={isHost}
                onEnd={handleEndVote}
                voteResult={voteResult}
                onClear={handleClearVoteResult}
                onPlanScheduled={handlePlanScheduled}
              />
            ) : (
              <WatchLounge onPropose={handlePropose} />
            ))}
          {activity === 'study' && <StudyLounge socket={socket} roomId={id} isHost={isHost} />}
          {activity === 'chat' && (
            <ChatLounge
              socket={socket}
              roomId={id}
              isHost={isHost}
              onlineUsers={onlineUsers}
            />
          )}
          {activity === 'outing' &&
            (activeVote || voteResult ? (
              <GameVoting
                activeVote={activeVote}
                tallies={voteTallies}
                userVote={myVote}
                onVote={handleVote}
                isHost={isHost}
                onEnd={handleEndVote}
                voteResult={voteResult}
                onClear={handleClearVoteResult}
                roomId={id}
                onPlanScheduled={handlePlanScheduled}
              />
            ) : (
              <OutingLounge
                socket={socket}
                roomId={id}
                isHost={isHost}
                onPropose={handlePropose}
              />
            ))}
          {activity !== 'none' &&
            activity !== 'game' &&
            activity !== 'watch' &&
            activity !== 'study' &&
            activity !== 'outing' &&
            activity !== 'chat' && <ComingSoon activity={activity} />}
        </div>

        {/* Chat panel */}
        <div
          className={`${
            mobileTab === 'chat' ? 'flex w-full' : 'hidden'
          } lg:flex flex-col lg:w-76 border-l border-hairline bg-surface-alt/60 flex-shrink-0`}
        >
          {/* Chat header */}
          <div className="px-4 py-3.5 border-b border-hairline flex-shrink-0 flex items-center justify-between">
            <span className="editorial-kicker flex items-center gap-1.5">
              <MessageCircle size={12} strokeWidth={1.5} />
              Room Notes
            </span>
            <span className="text-[11px] font-mono text-ink-muted">{messages.length}</span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {messages.length === 0 && (
              <p className="text-ink-muted text-xs text-center py-8 italic">
                Quiet so far — break the ice.
              </p>
            )}
            {messages.map((msg, i) => {
              const isMe = msg.sender?.toString() === user?._id?.toString();
              const isSystem = msg.type === 'system';

              if (isSystem) {
                return (
                  <p key={i} className="text-ink-muted text-[11px] text-center py-1 italic">
                    {msg.content}
                  </p>
                );
              }

              const isEditable = nowMs - new Date(msg.createdAt).getTime() < 30 * 60 * 1000;

              return (
                <div
                  key={i}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative`}
                >
                  {!isMe && (
                    <div className="flex items-center gap-2 mb-1 px-0.5 flex-wrap">
                      <Link
                        to={`/profile/${msg.sender}`}
                        className="text-ink-secondary hover:text-terracotta text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        {msg.senderName}
                      </Link>
                      {renderChatRequestButton(msg.sender, msg.senderName)}
                    </div>
                  )}

                  <div
                    className={`flex items-center gap-1.5 max-w-[90%] ${
                      isMe ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    {/* Action buttons (only for own messages) */}
                    {isMe && (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5 bg-surface border border-hairline rounded-sm p-0.5 flex-shrink-0">
                        {isEditable && (
                          <button
                            onClick={() => handleStartEdit(msg._id, msg.content)}
                            className="p-1 text-ink-muted hover:text-terracotta rounded-sm hover:bg-surface-alt transition-colors cursor-pointer"
                            title="Edit message"
                            aria-label="Edit message"
                          >
                            <Edit2 size={10} strokeWidth={1.5} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteMsg(msg._id)}
                          className="p-1 text-ink-muted hover:text-terracotta rounded-sm hover:bg-terracotta-soft transition-colors cursor-pointer"
                          title="Delete message"
                          aria-label="Delete message"
                        >
                          <Trash2 size={10} strokeWidth={1.5} />
                        </button>
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`px-3 py-2 rounded-md text-xs sm:text-sm break-words leading-relaxed border ${
                        isMe
                          ? 'bg-terracotta-soft text-ink border-terracotta-border'
                          : 'bg-surface text-ink border-hairline'
                      }`}
                    >
                      {editingMessageId === msg._id ? (
                        <div className="flex flex-col gap-1.5 min-w-[160px]">
                          <input
                            type="text"
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="input-field px-2 py-1 text-xs"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(msg._id);
                              if (e.key === 'Escape') setEditingMessageId(null);
                            }}
                          />
                          <div className="flex gap-1 justify-end">
                            <button
                              onClick={() => setEditingMessageId(null)}
                              className="px-2 py-0.5 rounded-sm hover:bg-surface-alt text-[10px] text-ink-muted"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSaveEdit(msg._id)}
                              className="px-2 py-0.5 rounded-sm bg-terracotta text-onaccent text-[10px] font-medium"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          {msg.content}
                          {msg.isEdited && (
                            <span
                              className="text-[10px] text-ink-muted italic ml-1.5"
                              title="Edited message"
                            >
                              (edited)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-ink-muted text-[10px] mt-1 px-0.5 font-mono">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-hairline bg-surface flex-shrink-0">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Write a note..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                maxLength={500}
                className="input-field flex-1 text-sm py-2"
              />
              <button
                onClick={sendMessage}
                disabled={!messageInput.trim()}
                className="btn-primary px-3 py-2 flex-shrink-0"
                aria-label="Send message"
              >
                <Send size={14} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DM Invite Modal */}
      {showInviteModal && (
        <div className="modal-backdrop">
          <div className="editorial-card max-w-sm w-full p-6 animate-fade-in relative text-left">
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-4 right-4 text-ink-muted hover:text-ink transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X size={18} strokeWidth={1.5} />
            </button>

            <span className="editorial-kicker block mb-1">Direct Invite</span>
            <div className="flex items-center gap-2 mb-1.5">
              <Users className="text-terracotta" size={18} strokeWidth={1.5} />
              <h3 className="font-serif font-semibold text-ink text-lg">Invite Friends via DM</h3>
            </div>
            <p className="text-ink-secondary text-xs mb-5 leading-relaxed">
              Send a room link directly to accepted friends so they can jump straight in.
            </p>

            {loadingFriends ? (
              <div className="py-8 text-center text-ink-muted text-xs">
                <div className="w-6 h-6 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin mx-auto mb-2" />
                Loading your friends...
              </div>
            ) : friends.length === 0 ? (
              <div className="editorial-card-alt py-6 px-4 text-center text-ink-secondary text-xs">
                <p className="mb-1 font-medium text-ink">No accepted friends yet.</p>
                <p className="text-[11px] text-ink-muted">
                  Send chat requests from user profiles or hangouts first.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {friends.map((friend) => {
                  const isInvited = invitedMap[friend._id];

                  return (
                    <div
                      key={friend._id}
                      className="editorial-card-alt p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-terracotta-soft border border-terracotta-border text-terracotta font-serif font-semibold flex items-center justify-center text-xs flex-shrink-0">
                          {friend.username?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-ink text-xs truncate">
                            {friend.name || friend.username}
                          </p>
                          <p className="text-[11px] text-ink-muted truncate">@{friend.username}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleSendInvite(friend._id, friend.username)}
                        disabled={isInvited}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                          isInvited
                            ? 'bg-olive-soft text-olive border border-olive-border cursor-not-allowed'
                            : 'btn-primary py-1.5 px-3 text-xs'
                        }`}
                      >
                        {isInvited ? (
                          <>
                            <Check size={12} strokeWidth={1.75} /> Sent
                          </>
                        ) : (
                          <>
                            <Send size={12} strokeWidth={1.5} /> Invite
                          </>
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

export default Room;
