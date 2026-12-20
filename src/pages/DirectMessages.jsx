import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { chatService } from '../services/chatService';
import { placeService } from '../services/placeService';
import { outingPlanService } from '../services/outingPlanService';
import { toast } from 'react-toastify';
import { handleAvatarError } from '../utils/avatarHelper';
import EditorialMapSnippet from '../components/common/EditorialMapSnippet';
import {
  Send,
  MessageSquare,
  Check,
  X,
  Trash2,
  Edit2,
  ArrowLeft,
  UserX,
  Search,
  MapPin,
  ExternalLink,
  Navigation,
  Bell,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pin,
  Ticket,
} from 'lucide-react';

const getDateDividerLabel = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (targetDate.getTime() === today.getTime()) {
    return 'Today';
  } else if (targetDate.getTime() === yesterday.getTime()) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString([], {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
};

const formatMessageTime = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const DirectMessages = () => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeChats, setActiveChats] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // { user: { _id, username, avatar } }
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Edit State
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingText, setEditingText] = useState('');

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Location Picker State
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  // Pinned & Shared Hangout Plans State
  const [pinnedPlans, setPinnedPlans] = useState([]);
  const [pinnedIdx, setPinnedIdx] = useState(0);
  const [myPlanIds, setMyPlanIds] = useState([]);
  const [joiningPlanId, setJoiningPlanId] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get('userId');
  const messagesEndRef = useRef(null);

  const fetchChatsAndRequests = useCallback(async () => {
    try {
      const [chats, requests] = await Promise.all([
        chatService.getActiveChats(),
        chatService.getPendingRequests(),
      ]);
      const loadedChats = chats || [];
      setActiveChats(loadedChats);
      setPendingRequests(requests || []);

      if (targetUserId) {
        const matched = loadedChats.find((c) => c.user?._id === targetUserId);
        if (matched) {
          setActiveChat(matched);
          setSearchParams({}, { replace: true });
        }
      }
    } catch (err) {
      console.error('Failed to fetch DMs or requests:', err);
    } finally {
      setLoadingChats(false);
    }
  }, [targetUserId, setSearchParams]);

  const fetchMessages = useCallback(async (otherUserId) => {
    setLoadingMessages(true);
    try {
      const data = await chatService.getMessageHistory(otherUserId);
      setMessages(data || []);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
      toast.error('Failed to load message history');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const handleSearchUser = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (searchQuery.trim().toLowerCase() === user?.username?.toLowerCase()) {
      setSearchError('You cannot search for yourself');
      setSearchResult(null);
      return;
    }

    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    try {
      const data = await chatService.searchUser(searchQuery);
      setSearchResult(data);
    } catch (err) {
      setSearchError(err.response?.data?.message || 'User not found');
    } finally {
      setSearching(false);
    }
  };

  const handleSendChatRequest = async () => {
    if (!searchResult) return;
    try {
      const response = await chatService.sendRequest(searchResult.user._id);
      setSearchResult((prev) => ({
        ...prev,
        relationship: 'pending_sent',
        requestId: response._id,
      }));
      setSearchQuery('');
      toast.success('Chat request sent!');
    } catch {
      toast.error('Failed to send chat request');
    }
  };

  const handleAcceptSearchRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'accept');
      setSearchResult((prev) => ({ ...prev, relationship: 'accepted' }));
      toast.success('Chat request accepted!');
      fetchChatsAndRequests();
    } catch {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectSearchRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'reject');
      setSearchResult((prev) => ({ ...prev, relationship: 'none', requestId: null }));
      toast.info('Chat request ignored');
      fetchChatsAndRequests();
    } catch {
      toast.error('Failed to ignore request');
    }
  };

  // Fetch lists on mount
  useEffect(() => {
    fetchChatsAndRequests();
  }, [fetchChatsAndRequests]);

  const handleMarkAsRead = useCallback(async (senderId) => {
    try {
      await chatService.markAsRead(senderId);
      setActiveChats((prev) =>
        prev.map((c) => (c.user._id === senderId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      console.error('Failed to mark messages as read:', err);
    }
  }, []);

  const fetchPlanContext = useCallback(async (otherUserId) => {
    try {
      const [sharedWithUser, mine] = await Promise.all([
        otherUserId ? outingPlanService.getPlansWithUser(otherUserId) : Promise.resolve([]),
        outingPlanService.getMyPlans(),
      ]);
      setPinnedPlans(sharedWithUser || []);
      setPinnedIdx(0);
      setMyPlanIds((mine || []).map((p) => p._id));
    } catch (err) {
      console.error('Failed to load pinned plans:', err);
    }
  }, []);

  // Periodically tick current time so expired pinned plans vanish as soon as dateTime passes
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Fetch messages & pinned plans when active chat changes
  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat.user._id);
      handleMarkAsRead(activeChat.user._id);
      fetchPlanContext(activeChat.user._id);
    } else {
      setMessages([]);
      setPinnedPlans([]);
    }
  }, [activeChat, fetchMessages, handleMarkAsRead, fetchPlanContext]);

  // Socket listeners
  useEffect(() => {
    if (!socket || !user?._id) return;

    const messageEvent = `direct-message-${user._id}`;
    const relationshipEvent = `chat-relationship-updated-${user._id}`;
    const messageUpdateEvent = `direct-message-updated-${user._id}`;
    const messageDeleteEvent = `direct-message-deleted-${user._id}`;
    const conversationDeleteEvent = `direct-conversation-deleted-${user._id}`;
    const planUpdateEvent = `outing-plan-updated-${user._id}`;

    const handleNewMessage = (newMsg) => {
      if (
        activeChat &&
        (newMsg.sender === activeChat.user._id || newMsg.receiver === activeChat.user._id)
      ) {
        setMessages((prev) => [...prev, newMsg]);

        if (newMsg.sender === activeChat.user._id) {
          handleMarkAsRead(activeChat.user._id);
        }
      }

      fetchChatsAndRequests();
    };

    const handleMessageUpdate = (updatedMsg) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === updatedMsg.messageId
            ? { ...m, content: updatedMsg.content, isEdited: true }
            : m
        )
      );
      fetchChatsAndRequests();
    };

    const handleMessageDelete = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
      fetchChatsAndRequests();
    };

    const handleConversationDelete = ({ otherUserId }) => {
      if (activeChat && activeChat.user._id === otherUserId) {
        setMessages([]);
      }
      fetchChatsAndRequests();
    };

    const handleRelationshipUpdate = ({ otherUserId, status }) => {
      fetchChatsAndRequests();

      if (activeChat && activeChat.user._id === otherUserId && status !== 'accepted') {
        setActiveChat(null);
        toast.info('Chat connection was updated.');
      }
    };

    const handlePlanUpdate = () => {
      if (activeChat?.user?._id) {
        fetchPlanContext(activeChat.user._id);
      }
    };

    socket.on(messageEvent, handleNewMessage);
    socket.on(relationshipEvent, handleRelationshipUpdate);
    socket.on(messageUpdateEvent, handleMessageUpdate);
    socket.on(messageDeleteEvent, handleMessageDelete);
    socket.on(conversationDeleteEvent, handleConversationDelete);
    socket.on(planUpdateEvent, handlePlanUpdate);

    return () => {
      socket.off(messageEvent, handleNewMessage);
      socket.off(relationshipEvent, handleRelationshipUpdate);
      socket.off(messageUpdateEvent, handleMessageUpdate);
      socket.off(messageDeleteEvent, handleMessageDelete);
      socket.off(conversationDeleteEvent, handleConversationDelete);
      socket.off(planUpdateEvent, handlePlanUpdate);
    };
  }, [socket, user?._id, activeChat, fetchChatsAndRequests, handleMarkAsRead, fetchPlanContext]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStartEdit = (msgId, content) => {
    setEditingMessageId(msgId);
    setEditingText(content);
  };

  const handleSaveEdit = async (msgId) => {
    if (!editingText.trim()) return;
    try {
      await chatService.editMessage(msgId, editingText.trim());
      setEditingMessageId(null);
      toast.success('Message updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to edit message');
    }
  };

  const handleDeleteMsg = async (msgId) => {
    if (!window.confirm('Are you sure you want to delete this message?')) return;
    try {
      await chatService.deleteMessage(msgId);
      toast.success('Message deleted');
    } catch {
      toast.error('Failed to delete message');
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeChat) return;
    if (
      !window.confirm(
        `Are you sure you want to clear your chat history with ${activeChat.user.username}? This will delete all messages permanently.`
      )
    )
      return;
    try {
      await chatService.deleteConversation(activeChat.user._id);
      toast.success('Conversation history cleared');
    } catch {
      toast.error('Failed to clear conversation');
    }
  };

  const handleRemoveConnection = async () => {
    if (!activeChat) return;
    if (
      !window.confirm(
        `Are you sure you want to remove ${activeChat.user.username} from your chats? You will no longer receive any messages from them.`
      )
    )
      return;
    try {
      await chatService.removeConnection(activeChat.user._id);
      setActiveChat(null);
      toast.success('Removed user from chats');
    } catch {
      toast.error('Failed to remove user from chats');
    }
  };

  const handleLocationLookup = async (queryText) => {
    const q = (queryText ?? locationSearch).trim();
    if (!q) {
      setLocationSuggestions([]);
      return;
    }
    try {
      setSearchingLocation(true);
      const data = await placeService.getAutocompleteSuggestions(q);
      setLocationSuggestions(data?.suggestions || []);
    } catch {
      setLocationSuggestions([]);
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setSelectedLocation({
          name: 'My Current Location',
          address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          lat: latitude,
          lng: longitude,
        });
        setShowLocationPicker(false);
        setLocationSearch('');
        setLocationSuggestions([]);
      },
      () => {
        toast.error('Unable to access your current location');
      }
    );
  };

  const handleJoinSharedPlan = async (sharedPlan) => {
    const planKey = sharedPlan?.planId || sharedPlan?.placeName;
    try {
      setJoiningPlanId(planKey);
      const joined = await outingPlanService.joinSharedPlan(sharedPlan.planId || 'copy', {
        placeName: sharedPlan.placeName,
        address: sharedPlan.address,
        lat: sharedPlan.lat,
        lng: sharedPlan.lng,
        mapsUrl: sharedPlan.mapsUrl,
        dateTime: sharedPlan.dateTime,
        remindAt: sharedPlan.remindAt,
        notes: sharedPlan.notes,
      });
      setMyPlanIds((prev) =>
        Array.from(new Set([...prev, joined._id, sharedPlan.planId].filter(Boolean)))
      );
      if (activeChat?.user?._id) {
        fetchPlanContext(activeChat.user._id);
      }
      toast.success('Notification set & added to your dashboard!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add shared plan notification');
    } finally {
      setJoiningPlanId(null);
    }
  };

  const handleSendMessage = async () => {
    if ((!messageInput.trim() && !selectedLocation) || !activeChat) return;
    const targetUserId = activeChat.user._id;
    const contentToSend = messageInput.trim();
    const locationToSend = selectedLocation;
    setMessageInput('');
    setSelectedLocation(null);
    setShowLocationPicker(false);

    try {
      await chatService.sendMessage(targetUserId, contentToSend, locationToSend);
    } catch {
      toast.error('Failed to send message');
      setMessageInput(contentToSend);
      setSelectedLocation(locationToSend);
    }
  };

  const handleAcceptRequest = async (requestId, requesterName) => {
    try {
      await chatService.handleRequest(requestId, 'accept');
      toast.success(`Chat request accepted. You can now chat with ${requesterName}!`);
      fetchChatsAndRequests();
    } catch {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'reject');
      toast.info('Chat request ignored');
      fetchChatsAndRequests();
    } catch {
      toast.error('Failed to ignore request');
    }
  };

  return (
    <div className="h-[calc(100dvh-4rem)] sm:h-[calc(100vh-4rem)] mt-16 bg-canvas flex overflow-hidden">
      {/* 1. Sidebar - Chat List & Requests */}
      <div
        className={`w-full md:w-80 lg:w-96 border-r border-hairline bg-surface flex flex-col flex-shrink-0 ${
          activeChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Sidebar Header */}
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between flex-shrink-0">
          <div>
            <span className="editorial-kicker block">Correspondence</span>
            <h2 className="font-serif font-semibold text-ink text-xl flex items-center gap-2 mt-0.5">
              Direct Messages
            </h2>
          </div>
          <MessageSquare size={18} strokeWidth={1.5} className="text-terracotta" />
        </div>

        {/* Sidebar Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* User Search Box inside DM Sidebar */}
          <div className="pb-4 border-b border-hairline space-y-2.5">
            <span className="editorial-kicker block px-1">Find Someone</span>
            <form onSubmit={handleSearchUser} className="flex gap-1.5">
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  size={13}
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  placeholder="Search username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-8 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="btn-primary px-3 py-2 text-xs flex-shrink-0"
              >
                {searching ? '...' : 'Find'}
              </button>
            </form>

            {searchResult && (
              <div className="editorial-card-alt p-2.5 flex items-center justify-between gap-2 animate-fade-in">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full border border-hairline bg-surface flex items-center justify-center overflow-hidden flex-shrink-0">
                    {searchResult.user.avatar ? (
                      <img
                        src={searchResult.user.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => handleAvatarError(e, searchResult.user.username)}
                      />
                    ) : (
                      <span className="text-ink font-serif font-semibold text-xs">
                        {searchResult.user.username[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-ink text-xs truncate">
                      {searchResult.user.username}
                    </p>
                    <p className="text-[10px] text-ink-muted truncate">Profile match</p>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {searchResult.relationship === 'none' && (
                    <button
                      onClick={handleSendChatRequest}
                      className="btn-primary px-2.5 py-1 text-[11px]"
                    >
                      Connect
                    </button>
                  )}
                  {searchResult.relationship === 'pending_sent' && (
                    <span className="badge-neutral">Sent</span>
                  )}
                  {searchResult.relationship === 'pending_received' && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleAcceptSearchRequest(searchResult.requestId)}
                        className="p-1.5 rounded-sm bg-olive-soft border border-olive-border text-olive hover:bg-olive hover:text-onaccent transition-colors cursor-pointer"
                        title="Accept"
                      >
                        <Check size={12} strokeWidth={1.75} />
                      </button>
                      <button
                        onClick={() => handleRejectSearchRequest(searchResult.requestId)}
                        className="p-1.5 rounded-sm bg-terracotta-soft border border-terracotta-border text-terracotta hover:bg-terracotta hover:text-onaccent transition-colors cursor-pointer"
                        title="Ignore"
                      >
                        <X size={12} strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                  {searchResult.relationship === 'accepted' && (
                    <button
                      onClick={() => {
                        setActiveChat(searchResult);
                        setSearchResult(null);
                        setSearchQuery('');
                      }}
                      className="btn-olive px-2.5 py-1 text-[11px]"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            )}

            {searchError && <p className="text-terracotta text-xs px-1">{searchError}</p>}
          </div>

          {/* Incoming Requests Section */}
          {pendingRequests.length > 0 && (
            <div className="space-y-2">
              <span className="editorial-kicker block px-1 text-terracotta">
                Incoming Requests ({pendingRequests.length})
              </span>
              <div className="space-y-1.5">
                {pendingRequests.map((req) => (
                  <div
                    key={req._id}
                    className="editorial-card border-terracotta-border bg-terracotta-soft/50 p-3 flex items-center justify-between gap-2"
                  >
                    <Link
                      to={`/profile/${req.sender._id}`}
                      className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
                      title="View Profile"
                    >
                      <div className="w-8 h-8 rounded-full border border-terracotta-border bg-surface flex items-center justify-center overflow-hidden flex-shrink-0">
                        {req.sender.avatar ? (
                          <img
                            src={req.sender.avatar}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => handleAvatarError(e, req.sender.username)}
                          />
                        ) : (
                          <span className="text-terracotta font-serif font-semibold text-xs">
                            {req.sender.username[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <span className="text-ink text-xs font-medium truncate">
                        {req.sender.username}
                      </span>
                    </Link>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => handleAcceptRequest(req._id, req.sender.username)}
                        className="w-7 h-7 rounded-sm bg-olive-soft border border-olive-border hover:bg-olive text-olive hover:text-onaccent flex items-center justify-center transition-colors cursor-pointer"
                        title="Accept"
                      >
                        <Check size={13} strokeWidth={1.75} />
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req._id)}
                        className="w-7 h-7 rounded-sm bg-surface border border-hairline hover:bg-terracotta-soft text-ink-muted hover:text-terracotta flex items-center justify-center transition-colors cursor-pointer"
                        title="Ignore"
                      >
                        <X size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Chats Section */}
          <div className="space-y-1.5">
            <span className="editorial-kicker block px-1 mb-2">Conversations</span>
            {loadingChats ? (
              <div className="text-center py-8">
                <div className="w-5 h-5 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin mx-auto" />
              </div>
            ) : activeChats.length === 0 ? (
              <p className="text-ink-muted text-xs text-center py-8 italic">
                No conversations yet. Search for a friend above to connect.
              </p>
            ) : (
              activeChats.map((chat) => {
                const isActive = activeChat && activeChat.user._id === chat.user._id;
                const hasUnread = chat.unreadCount > 0 && !isActive;
                return (
                  <button
                    key={chat.user._id}
                    onClick={() => setActiveChat(chat)}
                    className={`w-full text-left p-3 rounded-md flex items-center gap-3 transition-colors cursor-pointer border ${
                      isActive
                        ? 'bg-terracotta-soft border-terracotta-border text-ink'
                        : hasUnread
                        ? 'bg-olive-soft border-olive-border text-ink'
                        : 'border-transparent hover:bg-surface-alt text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full border border-hairline bg-surface-alt flex items-center justify-center overflow-hidden flex-shrink-0">
                      {chat.user.avatar ? (
                        <img
                          src={chat.user.avatar}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => handleAvatarError(e, chat.user.username)}
                        />
                      ) : (
                        <span className="text-terracotta font-serif font-semibold text-sm">
                          {chat.user.username[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>
                    {/* Username & Last Msg */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`font-medium text-sm truncate ${
                            isActive || hasUnread ? 'text-ink' : ''
                          }`}
                        >
                          {chat.user.username}
                        </p>
                        {hasUnread && (
                          <span className="w-2 h-2 rounded-full bg-terracotta flex-shrink-0" />
                        )}
                      </div>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          hasUnread ? 'text-ink font-medium' : 'text-ink-muted'
                        }`}
                      >
                        {chat.lastMessage ? chat.lastMessage.content : 'No messages yet'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 2. Main DM Workspace */}
      <div className={`w-full flex-1 flex-col bg-canvas ${activeChat ? 'flex' : 'hidden md:flex'}`}>
        {activeChat ? (
          <>
            {/* Active Chat Header */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-hairline bg-surface flex items-center justify-between flex-shrink-0 gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  onClick={() => setActiveChat(null)}
                  className="md:hidden p-2 rounded-md text-ink-secondary hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer flex-shrink-0"
                  title="Back to conversations"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={18} strokeWidth={1.5} />
                </button>

                <Link
                  to={`/profile/${activeChat.user._id}`}
                  className="flex items-center gap-3 group min-w-0"
                  title="View Profile"
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-hairline bg-surface-alt flex items-center justify-center overflow-hidden flex-shrink-0">
                    {activeChat.user.avatar ? (
                      <img
                        src={activeChat.user.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => handleAvatarError(e, activeChat.user.username)}
                      />
                    ) : (
                      <span className="text-terracotta font-serif font-semibold text-sm">
                        {activeChat.user.username[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif font-semibold text-ink text-base leading-tight truncate group-hover:text-terracotta transition-colors">
                      {activeChat.user.username}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-olive font-medium mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-olive" />
                      Connected · View profile
                    </span>
                  </div>
                </Link>
              </div>

              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={handleDeleteConversation}
                  className="btn-secondary p-2 sm:px-3 sm:py-1.5 text-xs"
                  title="Clear Chat History"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                  <span className="hidden sm:inline">Clear Chat</span>
                </button>
                <button
                  onClick={handleRemoveConnection}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-md border border-terracotta-border bg-terracotta-soft hover:bg-terracotta text-terracotta hover:text-onaccent text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                  title="Remove from Chats"
                >
                  <UserX size={14} strokeWidth={1.5} />
                  <span className="hidden sm:inline">Disconnect</span>
                </button>
              </div>
            </div>

            {/* Pinned Hangout Plan Banner (Directly below user's name, fixed above messages) */}
            {(() => {
              const activePinnedPlans = pinnedPlans.filter(
                (p) => p?.dateTime && new Date(p.dateTime).getTime() > nowTick
              );
              if (activePinnedPlans.length === 0) return null;

              const safeIdx = Math.min(pinnedIdx, activePinnedPlans.length - 1);
              const pinned = activePinnedPlans[safeIdx];
              const taggedNames = (pinned.members || []).map((m) => m.username).filter(Boolean);

              return (
                <div className="px-4 sm:px-6 py-3 border-b border-olive-border bg-olive-soft flex-shrink-0">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <Pin
                        size={15}
                        strokeWidth={1.5}
                        className="text-olive flex-shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="editorial-kicker text-olive">Pinned Plan</span>
                          <span className="font-serif text-sm font-semibold text-ink truncate">
                            {pinned.placeName}
                          </span>
                          <span className="badge-olive inline-flex items-center gap-1">
                            <Bell size={10} strokeWidth={1.5} />
                            {pinned.reminderSent ? 'Notified' : 'Reminder Set'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-secondary mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} strokeWidth={1.5} className="text-olive" />
                            {new Date(pinned.dateTime).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </span>
                          {pinned.address && (
                            <span className="inline-flex items-center gap-1 truncate max-w-[240px]">
                              <MapPin size={11} strokeWidth={1.5} className="text-terracotta flex-shrink-0" />
                              <span className="truncate">{pinned.address}</span>
                            </span>
                          )}
                          {taggedNames.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-ink">
                              <Users size={11} strokeWidth={1.5} className="text-olive" />
                              {taggedNames.map((u) => `@${u}`).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {activePinnedPlans.length > 1 && (
                        <div className="flex items-center gap-1 bg-surface border border-hairline rounded-sm px-1.5 py-0.5 text-xs text-ink-secondary">
                          <button
                            type="button"
                            onClick={() =>
                              setPinnedIdx(
                                (prev) =>
                                  (prev - 1 + activePinnedPlans.length) % activePinnedPlans.length
                              )
                            }
                            className="p-0.5 hover:text-ink cursor-pointer"
                            title="Previous pinned plan"
                          >
                            <ChevronLeft size={13} strokeWidth={1.5} />
                          </button>
                          <span className="font-mono text-[11px]">
                            {safeIdx + 1}/{activePinnedPlans.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPinnedIdx((prev) => (prev + 1) % activePinnedPlans.length)
                            }
                            className="p-0.5 hover:text-ink cursor-pointer"
                            title="Next pinned plan"
                          >
                            <ChevronRight size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                      {pinned.mapsLink && (
                        <a
                          href={pinned.mapsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary px-2.5 py-1 text-xs"
                        >
                          Maps <ExternalLink size={11} strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-7 h-7 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <div className="w-12 h-12 rounded-md bg-surface-alt border border-hairline flex items-center justify-center text-terracotta mb-3">
                    <MessageSquare size={22} strokeWidth={1.5} />
                  </div>
                  <p className="font-serif text-lg text-ink font-medium">Break the ice</p>
                  <p className="text-xs mt-1 text-ink-muted">
                    Send a message or drop a spot on the map to {activeChat.user.username}.
                  </p>
                </div>
              ) : (
                (() => {
                  let lastDateLabel = null;
                  return messages.map((msg) => {
                    const dateLabel = getDateDividerLabel(msg.createdAt);
                    const showDateDivider = Boolean(dateLabel && dateLabel !== lastDateLabel);
                    if (showDateDivider) {
                      lastDateLabel = dateLabel;
                    }
                    const isMe = msg.sender.toString() === user?._id.toString();
                    const isEditable =
                      nowTick - new Date(msg.createdAt).getTime() < 30 * 60 * 1000;

                    return (
                      <div key={msg._id} className="w-full">
                        {/* Centered Date Divider */}
                        {showDateDivider && (
                          <div className="flex items-center justify-center my-5 animate-fade-in">
                            <span className="px-3 py-1 rounded-sm bg-surface border border-hairline text-ink-secondary text-[11px] font-medium inline-flex items-center gap-1.5">
                              <Calendar size={11} strokeWidth={1.5} className="text-terracotta" />
                              {dateLabel}
                            </span>
                          </div>
                        )}

                        <div
                          className={`flex flex-col ${
                            isMe ? 'items-end' : 'items-start'
                          } group relative mb-2`}
                        >
                          <div
                            className={`flex items-center gap-2 max-w-[90%] sm:max-w-[75%] ${
                              isMe ? 'flex-row-reverse' : 'flex-row'
                            }`}
                          >
                            {/* Action buttons (only for own messages) */}
                            {isMe && (
                              <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5 bg-surface border border-hairline rounded-sm p-0.5 flex-shrink-0">
                                {isEditable && (
                                  <button
                                    onClick={() => handleStartEdit(msg._id, msg.content)}
                                    className="p-1 text-ink-muted hover:text-terracotta rounded-sm hover:bg-surface-alt transition-colors cursor-pointer"
                                    title="Edit message"
                                    aria-label="Edit message"
                                  >
                                    <Edit2 size={12} strokeWidth={1.5} />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteMsg(msg._id)}
                                  className="p-1 text-ink-muted hover:text-terracotta rounded-sm hover:bg-terracotta-soft transition-colors cursor-pointer"
                                  title="Delete message"
                                  aria-label="Delete message"
                                >
                                  <Trash2 size={12} strokeWidth={1.5} />
                                </button>
                              </div>
                            )}

                            {/* Message content bubble */}
                            <div
                              className={`px-4 py-2.5 rounded-md text-xs sm:text-sm break-words leading-relaxed border ${
                                isMe
                                  ? 'bg-terracotta-soft text-ink border-terracotta-border'
                                  : 'bg-surface text-ink border-hairline'
                              }`}
                            >
                              {editingMessageId === msg._id ? (
                                <div className="flex flex-col gap-1.5 min-w-[200px]">
                                  <input
                                    type="text"
                                    value={editingText}
                                    onChange={(e) => setEditingText(e.target.value)}
                                    className="input-field px-2.5 py-1.5 text-xs"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveEdit(msg._id);
                                      if (e.key === 'Escape') setEditingMessageId(null);
                                    }}
                                  />
                                  <div className="flex gap-1.5 justify-end">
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
                                (() => {
                                  const roomMatch = msg.content.match(/\/room\/([a-fA-F0-9]{24})/);
                                  const roomId = roomMatch ? roomMatch[1] : null;
                                  const loc = msg.location;
                                  const hasLoc = Boolean(
                                    loc &&
                                      (loc.mapsUrl ||
                                        loc.name ||
                                        loc.address ||
                                        (loc.lat != null && loc.lng != null))
                                  );
                                  const hasCoords =
                                    hasLoc && loc.lat != null && loc.lng != null;
                                  const directionsUrl = hasCoords
                                    ? `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`
                                    : loc?.mapsUrl;

                                  const sp = msg.sharedPlan;
                                  const hasSharedPlan = Boolean(sp && sp.placeName);
                                  const isPlanSetForMe = Boolean(
                                    sp?.planId && myPlanIds.includes(sp.planId)
                                  );
                                  const spKey = sp?.planId || sp?.placeName;

                                  return (
                                    <div>
                                      <span>{msg.content}</span>
                                      {msg.isEdited && (
                                        <span
                                          className="text-[10px] text-ink-muted italic ml-1.5 font-normal"
                                          title="Edited message"
                                        >
                                          (edited)
                                        </span>
                                      )}

                                      {hasSharedPlan && (
                                        <div className="mt-3 p-3.5 rounded-md border border-olive-border bg-olive-soft/60 space-y-2">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="editorial-kicker text-olive flex items-center gap-1">
                                              <Calendar size={11} strokeWidth={1.5} /> Shared Outing Plan
                                            </span>
                                            {sp.mapsUrl && (
                                              <a
                                                href={sp.mapsUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-olive hover:underline font-medium flex items-center gap-1"
                                              >
                                                Maps <ExternalLink size={10} strokeWidth={1.5} />
                                              </a>
                                            )}
                                          </div>
                                          <p className="font-serif text-sm font-semibold text-ink">
                                            {sp.placeName}
                                          </p>
                                          {sp.address && (
                                            <p className="text-xs text-ink-secondary flex items-center gap-1.5">
                                              <MapPin
                                                size={11}
                                                strokeWidth={1.5}
                                                className="text-terracotta flex-shrink-0"
                                              />
                                              <span>{sp.address}</span>
                                            </p>
                                          )}
                                          {sp.dateTime && (
                                            <p className="text-xs text-ink flex items-center gap-1.5">
                                              <Clock
                                                size={11}
                                                strokeWidth={1.5}
                                                className="text-olive flex-shrink-0"
                                              />
                                              <span>
                                                {new Date(sp.dateTime).toLocaleString([], {
                                                  dateStyle: 'medium',
                                                  timeStyle: 'short',
                                                })}
                                              </span>
                                            </p>
                                          )}
                                          {sp.notes && (
                                            <p className="text-xs text-ink-secondary italic">
                                              &ldquo;{sp.notes}&rdquo;
                                            </p>
                                          )}
                                          {sp.taggedUsers && sp.taggedUsers.length > 0 && (
                                            <p className="text-[11px] text-ink-secondary flex items-center gap-1 flex-wrap">
                                              <Users size={11} strokeWidth={1.5} />
                                              <span>
                                                With:{' '}
                                                {sp.taggedUsers
                                                  .map((u) => `@${u.username}`)
                                                  .filter(Boolean)
                                                  .join(', ')}
                                              </span>
                                            </p>
                                          )}
                                          <div className="pt-1">
                                            {isPlanSetForMe ? (
                                              <span className="badge-olive inline-flex items-center gap-1.5">
                                                <Check size={12} strokeWidth={1.75} />
                                                Saved on Your Dashboard
                                              </span>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => handleJoinSharedPlan(sp)}
                                                disabled={joiningPlanId === spKey}
                                                className="btn-olive w-full py-1.5 text-xs"
                                              >
                                                <Bell size={12} strokeWidth={1.5} />
                                                {joiningPlanId === spKey
                                                  ? 'Setting Reminder...'
                                                  : 'Add Reminder to My Dashboard'}
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      )}

                                      {hasLoc && (
                                        <div className="mt-3">
                                          <EditorialMapSnippet
                                            lat={loc.lat}
                                            lng={loc.lng}
                                            label={loc.name || 'Meeting Location'}
                                            address={loc.address}
                                            mapsUrl={directionsUrl}
                                            heightClass="h-36"
                                            compact
                                          />
                                        </div>
                                      )}

                                      {roomId && (
                                        <div className="mt-3 pt-2.5 border-t border-hairline flex items-center justify-between gap-3">
                                          <span className="inline-flex items-center gap-1.5 text-xs text-olive font-medium">
                                            <Ticket size={13} strokeWidth={1.5} />
                                            Room Invite
                                          </span>
                                          <Link
                                            to={`/room/${roomId}`}
                                            className="btn-primary px-3 py-1 text-xs"
                                          >
                                            Join Room
                                          </Link>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()
                              )}
                            </div>
                          </div>

                          <span className="text-[10px] text-ink-muted font-mono mt-1 px-0.5">
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  });
                })()
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <div className="p-3 sm:p-4 border-t border-hairline bg-surface flex-shrink-0 space-y-2.5">
              {/* Location Picker Popover */}
              {showLocationPicker && (
                <div className="max-w-4xl mx-auto editorial-card p-4 space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink flex items-center gap-1.5">
                      <MapPin size={14} strokeWidth={1.5} className="text-terracotta" />
                      Attach Meeting Map Pin
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowLocationPicker(false)}
                      className="text-ink-muted hover:text-ink p-0.5 cursor-pointer"
                      aria-label="Close location picker"
                    >
                      <X size={15} strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Search place or area (e.g. Kailash Lassi, Dombivli East)..."
                      value={locationSearch}
                      onChange={(e) => {
                        setLocationSearch(e.target.value);
                        if (e.target.value.trim().length >= 3) {
                          handleLocationLookup(e.target.value);
                        } else {
                          setLocationSuggestions([]);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleLocationLookup(locationSearch);
                        }
                      }}
                      className="input-field flex-1 min-w-[200px] py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleLocationLookup(locationSearch)}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      {searchingLocation ? 'Searching...' : 'Find'}
                    </button>
                    <button
                      type="button"
                      onClick={handleUseCurrentGps}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <Navigation size={12} strokeWidth={1.5} /> My GPS
                    </button>
                  </div>

                  {locationSuggestions.length > 0 && (
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {locationSuggestions.map((s) => (
                        <button
                          key={s.placeId}
                          type="button"
                          onClick={() => {
                            setSelectedLocation({
                              name: s.name || s.formatted?.split(',')[0] || locationSearch.trim(),
                              address: s.formatted || '',
                              lat: s.lat,
                              lng: s.lon,
                            });
                            setShowLocationPicker(false);
                            setLocationSearch('');
                            setLocationSuggestions([]);
                          }}
                          className="w-full text-left px-3 py-2 rounded-sm bg-surface-alt hover:bg-terracotta-soft border border-hairline text-xs text-ink flex items-start gap-2 transition-colors cursor-pointer"
                        >
                          <MapPin
                            size={13}
                            strokeWidth={1.5}
                            className="text-terracotta mt-0.5 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{s.name || s.formatted}</p>
                            {s.formatted && (
                              <p className="text-[11px] text-ink-muted truncate">{s.formatted}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {locationSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLocation({
                          name: locationSearch.trim(),
                          address: locationSearch.trim(),
                          lat: null,
                          lng: null,
                        });
                        setShowLocationPicker(false);
                        setLocationSearch('');
                        setLocationSuggestions([]);
                      }}
                      className="w-full text-left px-3 py-2 rounded-sm bg-olive-soft hover:bg-olive/15 border border-olive-border text-xs text-olive font-medium cursor-pointer flex items-center gap-1.5"
                    >
                      <MapPin size={13} strokeWidth={1.5} />
                      Attach &ldquo;{locationSearch.trim()}&rdquo; as Maps link
                    </button>
                  )}
                </div>
              )}

              {/* Selected Location Preview Chip */}
              {selectedLocation && (
                <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-olive-soft border border-olive-border text-xs text-ink">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin size={14} strokeWidth={1.5} className="text-olive flex-shrink-0" />
                    <span className="font-medium truncate">{selectedLocation.name}</span>
                    {selectedLocation.address &&
                      selectedLocation.address !== selectedLocation.name && (
                        <span className="text-ink-secondary truncate hidden sm:inline">
                          · {selectedLocation.address}
                        </span>
                      )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLocation(null)}
                    className="text-ink-muted hover:text-ink p-0.5 cursor-pointer flex-shrink-0"
                    title="Remove attached location"
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                </div>
              )}

              <div className="flex gap-2 max-w-4xl mx-auto items-center">
                <button
                  type="button"
                  onClick={() => setShowLocationPicker((prev) => !prev)}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-md border flex items-center justify-center transition-colors cursor-pointer flex-shrink-0 ${
                    showLocationPicker || selectedLocation
                      ? 'bg-terracotta-soft border-terracotta text-terracotta'
                      : 'bg-surface-alt border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                  }`}
                  title="Attach meeting map location"
                  aria-label="Attach meeting map location"
                >
                  <MapPin size={16} strokeWidth={1.5} />
                </button>
                <input
                  type="text"
                  placeholder={`Write to ${activeChat.user.username}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  maxLength={1000}
                  className="input-field flex-1 py-2.5 text-xs sm:text-sm"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() && !selectedLocation}
                  className="btn-primary w-10 h-10 sm:w-11 sm:h-11 p-0 flex-shrink-0"
                  aria-label="Send message"
                >
                  <Send size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <div className="w-14 h-14 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center mb-4 text-terracotta">
              <MessageSquare size={26} strokeWidth={1.5} />
            </div>
            <span className="editorial-kicker mb-1">Private Correspondence</span>
            <h3 className="font-serif font-semibold text-ink text-2xl mb-1.5">
              Direct Messages
            </h3>
            <p className="text-ink-secondary text-sm max-w-sm leading-relaxed">
              Select a thread on the left or search for a friend to swap plans and drop meeting pins.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DirectMessages;
