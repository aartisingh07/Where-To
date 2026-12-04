import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { chatService } from '../services/chatService';
import { placeService } from '../services/placeService';
import { outingPlanService } from '../services/outingPlanService';
import { toast } from 'react-toastify';
import { handleAvatarError } from '../utils/avatarHelper';
import { FiSend, FiUser, FiMessageSquare, FiClock, FiPlusCircle, FiCheck, FiX, FiTrash2, FiEdit2, FiArrowLeft, FiUserX, FiSearch, FiMapPin, FiExternalLink, FiNavigation, FiBell, FiCalendar, FiUsers, FiChevronLeft, FiChevronRight } from 'react-icons/fi';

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
        chatService.getPendingRequests()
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
        requestId: response._id
      }));
      setSearchQuery('');
      toast.success('Chat request sent successfully!');
    } catch (err) {
      toast.error('Failed to send chat request');
    }
  };

  const handleAcceptSearchRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'accept');
      setSearchResult((prev) => ({ ...prev, relationship: 'accepted' }));
      toast.success('Chat request accepted!');
      fetchChatsAndRequests();
    } catch (err) {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectSearchRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'reject');
      setSearchResult((prev) => ({ ...prev, relationship: 'none', requestId: null }));
      toast.info('Chat request ignored');
      fetchChatsAndRequests();
    } catch (err) {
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
      // If the message is part of our active conversation
      if (activeChat && (newMsg.sender === activeChat.user._id || newMsg.receiver === activeChat.user._id)) {
        setMessages((prev) => [...prev, newMsg]);
        
        // Mark as read if the other user sent it
        if (newMsg.sender === activeChat.user._id) {
          handleMarkAsRead(activeChat.user._id);
        }
      }
      
      // Refresh the chat lists so last message snippet is updated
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
      
      // If the currently active chat connection was closed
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
    } catch (err) {
      toast.error('Failed to delete message');
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeChat) return;
    if (!window.confirm(`Are you sure you want to clear your chat history with ${activeChat.user.username}? This will delete all messages permanently.`)) return;
    try {
      await chatService.deleteConversation(activeChat.user._id);
      toast.success('Conversation history cleared');
    } catch (err) {
      toast.error('Failed to clear conversation');
    }
  };

  const handleRemoveConnection = async () => {
    if (!activeChat) return;
    if (!window.confirm(`Are you sure you want to remove ${activeChat.user.username} from your chats? You will no longer receive any messages from them.`)) return;
    try {
      await chatService.removeConnection(activeChat.user._id);
      setActiveChat(null);
      toast.success('Removed user from chats');
    } catch (err) {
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
      setMyPlanIds((prev) => Array.from(new Set([...prev, joined._id, sharedPlan.planId].filter(Boolean))));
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
    setMessageInput(''); // Clear immediately for snappy UX
    setSelectedLocation(null);
    setShowLocationPicker(false);

    try {
      await chatService.sendMessage(targetUserId, contentToSend, locationToSend);
      // Local socket listener will append and refresh chats list
    } catch (err) {
      toast.error('Failed to send message');
      setMessageInput(contentToSend); // Restore text on failure
      setSelectedLocation(locationToSend);
    }
  };

  const handleAcceptRequest = async (requestId, requesterName) => {
    try {
      await chatService.handleRequest(requestId, 'accept');
      toast.success(`Chat request accepted. You can now chat with ${requesterName}!`);
      fetchChatsAndRequests();
    } catch (err) {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await chatService.handleRequest(requestId, 'reject');
      toast.info('Chat request ignored');
      fetchChatsAndRequests();
    } catch (err) {
      toast.error('Failed to ignore request');
    }
  };

  return (
    <div className="h-[calc(100dvh-4rem)] sm:h-[calc(100vh-4rem)] mt-16 bg-dark-900 flex overflow-hidden">
      {/* 1. Sidebar - Chat List & Requests */}
      <div className={`w-full md:w-80 lg:w-96 border-r border-white/5 bg-dark-950 flex flex-col flex-shrink-0 ${activeChat ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between flex-shrink-0 bg-dark-900/40">
          <h2 className="font-display font-bold text-white text-lg flex items-center gap-2">
            <FiMessageSquare className="text-primary-400" />
            Direct Messages
          </h2>
        </div>

        {/* Sidebar Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          
          {/* User Search Box inside DM Sidebar */}
          <div className="pb-3 border-b border-white/5 space-y-2">
            <p className="text-white/30 text-[10px] uppercase tracking-widest font-semibold px-2">
              Find Users to Chat
            </p>
            <form onSubmit={handleSearchUser} className="flex gap-1.5 px-2">
              <div className="relative flex-1">
                <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" size={13} />
                <input
                  type="text"
                  placeholder="Search username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-8 pr-2.5 py-2 text-xs text-white
                             placeholder-white/20 focus:outline-none focus:border-primary-500/40
                             transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-3 py-2 rounded-lg bg-primary-500/25 border border-primary-500/25 hover:bg-primary-500/40 text-primary-300 hover:text-white text-xs font-semibold transition-colors flex-shrink-0 cursor-pointer"
              >
                {searching ? '...' : 'Search'}
              </button>
            </form>

            {searchResult && (
              <div className="mx-2 p-2.5 rounded-xl border border-white/5 bg-white/3 flex items-center justify-between gap-2 animate-fade-in">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 p-0.5 flex-shrink-0">
                    <div className="w-full h-full rounded-full bg-dark-800 flex items-center justify-center overflow-hidden">
                      {searchResult.user.avatar ? (
                        <img 
                          src={searchResult.user.avatar} 
                          alt="" 
                          className="w-full h-full object-cover" 
                          onError={(e) => handleAvatarError(e, searchResult.user.username)}
                        />
                      ) : (
                        <span className="text-white text-[10px] font-bold">{searchResult.user.username[0]?.toUpperCase()}</span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-[11px] truncate leading-tight">{searchResult.user.username}</p>
                    <p className="text-[9px] text-white/30 truncate leading-none mt-0.5">Found profile</p>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {searchResult.relationship === 'none' && (
                    <button
                      onClick={handleSendChatRequest}
                      className="px-2.5 py-1.5 rounded-lg bg-primary-500/20 border border-primary-500/25 hover:bg-primary-500/45 text-primary-300 hover:text-white text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  )}
                  {searchResult.relationship === 'pending_sent' && (
                    <span className="text-[9px] text-white/40 bg-white/5 border border-white/10 px-1.5 py-1 rounded">
                      Sent
                    </span>
                  )}
                  {searchResult.relationship === 'pending_received' && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleAcceptSearchRequest(searchResult.requestId)}
                        className="p-1.5 rounded-lg bg-neon-green/20 hover:bg-neon-green/30 text-neon-green transition-colors cursor-pointer"
                        title="Accept"
                      >
                        <FiCheck size={12} />
                      </button>
                      <button
                        onClick={() => handleRejectSearchRequest(searchResult.requestId)}
                        className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors cursor-pointer"
                        title="Ignore"
                      >
                        <FiX size={12} />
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
                      className="px-2.5 py-1.5 rounded-lg bg-neon-green/20 border border-neon-green/25 hover:bg-neon-green/35 text-neon-green text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      Chat
                    </button>
                  )}
                </div>
              </div>
            )}

            {searchError && (
              <p className="text-red-400 text-[10px] mt-1 px-3">{searchError}</p>
            )}
          </div>
          
          {/* Incoming Requests Section */}
          {pendingRequests.length > 0 && (
            <div className="space-y-2">
              <p className="text-white/30 text-[10px] uppercase tracking-widest font-semibold px-2">
                Chat Requests ({pendingRequests.length})
              </p>
              <div className="space-y-1">
                {pendingRequests.map((req) => (
                  <div key={req._id} className="glass-card p-3 flex items-center justify-between gap-2 border-primary-500/20 bg-primary-500/5">
                    <Link to={`/profile/${req.sender._id}`} className="flex items-center gap-2 min-w-0 hover:opacity-80 transition-opacity" title="View Profile">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 p-0.5 flex-shrink-0">
                        <div className="w-full h-full rounded-full bg-dark-800 flex items-center justify-center overflow-hidden">
                          {req.sender.avatar ? (
                            <img 
                              src={req.sender.avatar} 
                              alt="" 
                              className="w-full h-full object-cover" 
                              onError={(e) => handleAvatarError(e, req.sender.username)}
                            />
                          ) : (
                            <span className="text-white text-xs font-bold">{req.sender.username[0]?.toUpperCase()}</span>
                          )}
                        </div>
                      </div>
                      <span className="text-white text-xs font-semibold truncate">{req.sender.username}</span>
                    </Link>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => handleAcceptRequest(req._id, req.sender.username)}
                        className="w-7 h-7 rounded-lg bg-neon-green/20 hover:bg-neon-green/30 text-neon-green flex items-center justify-center transition-colors cursor-pointer"
                        title="Accept"
                      >
                        <FiCheck size={14} />
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req._id)}
                        className="w-7 h-7 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                        title="Ignore"
                      >
                        <FiX size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Chats Section */}
          <div className="space-y-1">
            <p className="text-white/30 text-[10px] uppercase tracking-widest font-semibold px-2 mb-2">
              Conversations
            </p>
            {loadingChats ? (
              <div className="text-center py-6">
                <div className="w-5 h-5 border border-white/20 border-t-primary-500 rounded-full animate-spin mx-auto" />
              </div>
            ) : activeChats.length === 0 ? (
              <p className="text-white/20 text-xs text-center py-8">
                No conversations yet. Search for a user above to start chatting!
              </p>
            ) : (
              activeChats.map((chat) => {
                const isActive = activeChat && activeChat.user._id === chat.user._id;
                return (
                  <button
                    key={chat.user._id}
                    onClick={() => setActiveChat(chat)}
                    className={`w-full text-left p-3 rounded-xl flex items-center gap-3 transition-all duration-200 cursor-pointer
                      ${isActive 
                        ? 'bg-primary-500/10 border border-primary-500/20 text-white shadow-glow-purple-sm' 
                        : chat.unreadCount > 0
                          ? 'bg-primary-500/5 border border-primary-500/15 text-white shadow-glow-purple-sm'
                          : 'border border-transparent hover:bg-white/3 hover:border-white/5 text-white/70 hover:text-white'}`}
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 p-0.5 flex-shrink-0">
                      <div className="w-full h-full rounded-full bg-dark-800 flex items-center justify-center overflow-hidden">
                        {chat.user.avatar ? (
                          <img 
                            src={chat.user.avatar} 
                            alt="" 
                            className="w-full h-full object-cover" 
                            onError={(e) => handleAvatarError(e, chat.user.username)}
                          />
                        ) : (
                          <span className="text-white font-bold">{chat.user.username[0]?.toUpperCase()}</span>
                        )}
                      </div>
                    </div>
                    {/* Username & Last Msg */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`font-semibold text-xs truncate ${chat.unreadCount > 0 && !isActive ? 'text-primary-300' : ''}`}>
                          {chat.user.username}
                        </p>
                        {chat.unreadCount > 0 && !isActive && (
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                        )}
                      </div>
                      <p className={`text-[10px] truncate mt-0.5 ${chat.unreadCount > 0 && !isActive ? 'text-white font-medium' : 'text-white/30'}`}>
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
      <div className={`w-full flex-1 flex-col bg-dark-900 ${activeChat ? 'flex' : 'hidden md:flex'}`}>
        {activeChat ? (
          <>
            {/* Active Chat Header */}
            <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-white/5 bg-dark-950/40 flex items-center justify-between flex-shrink-0 gap-2">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button
                  onClick={() => setActiveChat(null)}
                  className="md:hidden p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/5 transition-colors cursor-pointer flex-shrink-0"
                  title="Back to conversations"
                >
                  <FiArrowLeft size={20} />
                </button>

                <Link to={`/profile/${activeChat.user._id}`} className="flex items-center gap-2.5 sm:gap-3 group min-w-0" title="View Profile">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 p-0.5 group-hover:scale-105 transition-transform duration-200 flex-shrink-0">
                    <div className="w-full h-full rounded-full bg-dark-800 flex items-center justify-center overflow-hidden">
                      {activeChat.user.avatar ? (
                        <img 
                          src={activeChat.user.avatar} 
                          alt="" 
                          className="w-full h-full object-cover" 
                          onError={(e) => handleAvatarError(e, activeChat.user.username)}
                        />
                      ) : (
                        <span className="text-white text-xs sm:text-sm font-bold">{activeChat.user.username[0]?.toUpperCase()}</span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-white text-xs sm:text-sm leading-tight truncate group-hover:text-primary-300 transition-colors">{activeChat.user.username}</p>
                    <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] text-neon-green font-semibold mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                      Active connection &middot; Profile &rarr;
                    </span>
                  </div>
                </Link>
              </div>

              <div className="flex gap-1.5 sm:gap-2 flex-shrink-0">
                <button
                  onClick={handleDeleteConversation}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                  title="Clear Chat History"
                >
                  <FiTrash2 size={14} />
                  <span className="hidden sm:inline">Clear Chat</span>
                </button>
                <button
                  onClick={handleRemoveConnection}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl border border-red-500/10 bg-red-500/5 hover:bg-red-500/15 hover:border-red-500/30 text-red-400 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                  title="Remove from Chats"
                >
                  <FiUserX size={14} />
                  <span className="hidden sm:inline">Remove Chat</span>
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
              const taggedNames = (pinned.members || [])
                .map((m) => m.username)
                .filter(Boolean);

              return (
                <div className="px-3 sm:px-6 py-2.5 border-b border-primary-500/20 bg-primary-500/10 flex-shrink-0">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="text-sm flex-shrink-0 mt-0.5" title="Pinned Hangout Plan">📌</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300">
                            Pinned Plan
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            {pinned.placeName}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 font-semibold">
                            {pinned.reminderSent ? '🔔 Notified' : '🔔 Reminder Set'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/65 mt-0.5">
                          <span>
                            ⏰ {new Date(pinned.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                          {pinned.address && (
                            <span className="truncate max-w-[220px]">📍 {pinned.address}</span>
                          )}
                          {taggedNames.length > 0 && (
                            <span className="text-primary-200/80 flex items-center gap-1">
                              <FiUsers size={11} />
                              {taggedNames.map((u) => `@${u}`).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {activePinnedPlans.length > 1 && (
                        <div className="flex items-center gap-1 bg-dark-900/60 border border-white/10 rounded-lg px-1.5 py-0.5 text-[11px] text-white/75">
                          <button
                            type="button"
                            onClick={() => setPinnedIdx((prev) => (prev - 1 + activePinnedPlans.length) % activePinnedPlans.length)}
                            className="p-0.5 hover:text-white cursor-pointer"
                            title="Previous pinned plan"
                          >
                            <FiChevronLeft size={13} />
                          </button>
                          <span className="font-mono text-[10px]">{safeIdx + 1}/{activePinnedPlans.length}</span>
                          <button
                            type="button"
                            onClick={() => setPinnedIdx((prev) => (prev + 1) % activePinnedPlans.length)}
                            className="p-0.5 hover:text-white cursor-pointer"
                            title="Next pinned plan"
                          >
                            <FiChevronRight size={13} />
                          </button>
                        </div>
                      )}
                      {pinned.mapsLink && (
                        <a
                          href={pinned.mapsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-primary-500/25 hover:bg-primary-500/40 border border-primary-500/30 text-primary-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          Maps <FiExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3 sm:space-y-4">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-2 border-white/20 border-t-primary-500 rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-white/20">
                  <FiMessageSquare size={36} className="mb-2 animate-bounce" />
                  <p className="text-sm font-medium">Say hello! 👋</p>
                  <p className="text-xs mt-1 text-white/10">Start the conversation with {activeChat.user.username}.</p>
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
                    const isEditable = Date.now() - new Date(msg.createdAt).getTime() < 30 * 60 * 1000;

                    return (
                      <div key={msg._id} className="w-full">
                        {/* WhatsApp-Style Centered Date Divider */}
                        {showDateDivider && (
                          <div className="flex items-center justify-center my-4 animate-fade-in">
                            <span className="px-3.5 py-1 rounded-full bg-dark-800/90 border border-white/10 text-white/70 text-[11px] font-semibold tracking-wide shadow-md flex items-center gap-1.5">
                              <span>📅</span> {dateLabel}
                            </span>
                          </div>
                        )}

                        <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative mb-2`}>
                      <div className={`flex items-center gap-1.5 sm:gap-2 max-w-[88%] sm:max-w-[75%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        
                        {/* Action buttons (only for own messages) */}
                        {isMe && (
                          <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5 bg-dark-950/80 border border-white/10 rounded-lg p-0.5 shadow-sm flex-shrink-0">
                            {isEditable && (
                              <button
                                onClick={() => handleStartEdit(msg._id, msg.content)}
                                className="p-1 text-white/50 hover:text-primary-300 rounded hover:bg-white/5 transition-colors cursor-pointer"
                                title="Edit message"
                              >
                                <FiEdit2 size={12} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteMsg(msg._id)}
                              className="p-1 text-white/50 hover:text-red-400 rounded hover:bg-white/5 transition-colors cursor-pointer"
                              title="Delete message"
                            >
                              <FiTrash2 size={12} />
                            </button>
                          </div>
                        )}

                        {/* Message content bubble */}
                        <div className={`px-3.5 py-2.5 sm:px-4 sm:py-2.5 rounded-2xl text-xs sm:text-sm break-words leading-relaxed shadow-sm
                          ${isMe
                            ? 'bg-primary-500/20 text-white rounded-tr-sm border border-primary-500/25 shadow-glow-purple-sm'
                            : 'bg-white/5 text-white/90 rounded-tl-sm border border-white/5'
                          }`}>
                          {editingMessageId === msg._id ? (
                            <div className="flex flex-col gap-1.5 min-w-[200px]">
                              <input
                                type="text"
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                className="w-full bg-dark-900/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary-500 transition-all"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveEdit(msg._id);
                                  if (e.key === 'Escape') setEditingMessageId(null);
                                }}
                              />
                              <div className="flex gap-1.5 justify-end">
                                <button onClick={() => setEditingMessageId(null)} className="px-2 py-0.5 rounded hover:bg-white/5 text-[9px] text-white/40">
                                  Cancel
                                </button>
                                <button onClick={() => handleSaveEdit(msg._id)} className="px-2 py-0.5 rounded bg-primary-500/20 text-[9px] text-primary-300 font-semibold">
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (() => {
                            const roomMatch = msg.content.match(/\/room\/([a-fA-F0-9]{24})/);
                            const roomId = roomMatch ? roomMatch[1] : null;
                            const loc = msg.location;
                            const hasLoc = Boolean(loc && (loc.mapsUrl || loc.name || loc.address || (loc.lat != null && loc.lng != null)));
                            const hasCoords = hasLoc && loc.lat != null && loc.lng != null;
                            const osmEmbedUrl = hasCoords
                              ? `https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - 0.006}%2C${loc.lat - 0.004}%2C${loc.lng + 0.006}%2C${loc.lat + 0.004}&layer=mapnik&marker=${loc.lat}%2C${loc.lng}`
                              : null;
                            const directionsUrl = hasCoords
                              ? `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`
                              : loc?.mapsUrl;

                            const sp = msg.sharedPlan;
                            const hasSharedPlan = Boolean(sp && sp.placeName);
                            const isPlanSetForMe = Boolean(sp?.planId && myPlanIds.includes(sp.planId));
                            const spKey = sp?.planId || sp?.placeName;

                            return (
                              <div>
                                <span>{msg.content}</span>
                                {msg.isEdited && (
                                  <span className="text-[9px] text-white/20 italic ml-1.5 font-normal" title="Edited message">(edited)</span>
                                )}
                                {hasSharedPlan && (
                                  <div className="mt-2.5 p-3 rounded-xl border border-primary-500/30 bg-dark-900/75 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300 flex items-center gap-1">
                                        <FiCalendar size={11} /> Shared Plan Notification
                                      </span>
                                      {sp.mapsUrl && (
                                        <a
                                          href={sp.mapsUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[11px] text-emerald-400 hover:underline font-semibold flex items-center gap-1"
                                        >
                                          Maps <FiExternalLink size={10} />
                                        </a>
                                      )}
                                    </div>
                                    <p className="text-xs sm:text-sm font-bold text-white">{sp.placeName}</p>
                                    {sp.address && (
                                      <p className="text-[11px] text-white/55 flex items-center gap-1">
                                        <FiMapPin size={11} className="text-primary-400 flex-shrink-0" />
                                        <span>{sp.address}</span>
                                      </p>
                                    )}
                                    {sp.dateTime && (
                                      <p className="text-[11px] text-white/75 flex items-center gap-1">
                                        <FiClock size={11} className="text-accent-400 flex-shrink-0" />
                                        <span>
                                          {new Date(sp.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                        </span>
                                      </p>
                                    )}
                                    {sp.notes && (
                                      <p className="text-[11px] text-white/60 italic">&ldquo;{sp.notes}&rdquo;</p>
                                    )}
                                    {sp.taggedUsers && sp.taggedUsers.length > 0 && (
                                      <p className="text-[10px] text-primary-200/80 flex items-center gap-1 flex-wrap">
                                        <FiUsers size={11} />
                                        <span>With: {sp.taggedUsers.map((u) => `@${u.username}`).filter(Boolean).join(', ')}</span>
                                      </p>
                                    )}
                                    <div className="pt-1">
                                      {isPlanSetForMe ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                                          <FiCheck size={12} /> Notification Set on Your Dashboard
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleJoinSharedPlan(sp)}
                                          disabled={joiningPlanId === spKey}
                                          className="w-full py-1.5 px-3 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                          <FiBell size={12} />
                                          {joiningPlanId === spKey ? 'Setting Notification...' : 'Set This Notification on My Dashboard'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {hasLoc && (
                                  <div className="mt-2.5 rounded-xl overflow-hidden border border-white/10 bg-dark-900/70">
                                    {osmEmbedUrl && (
                                      <iframe
                                        title={`Map for ${loc.name || 'shared location'}`}
                                        src={osmEmbedUrl}
                                        className="w-full h-36 border-0"
                                        loading="lazy"
                                      />
                                    )}
                                    <div className="p-2.5 flex items-center justify-between gap-3">
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-white flex items-center gap-1.5 truncate">
                                          <FiMapPin size={12} className="text-primary-400 flex-shrink-0" />
                                          <span className="truncate">{loc.name || 'Meeting Location'}</span>
                                        </p>
                                        {loc.address && (
                                          <p className="text-[10px] text-white/50 truncate mt-0.5">{loc.address}</p>
                                        )}
                                      </div>
                                      {directionsUrl && (
                                        <a
                                          href={directionsUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="px-2.5 py-1.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-[11px] font-semibold flex items-center gap-1 flex-shrink-0 transition-colors"
                                        >
                                          <FiNavigation size={11} />
                                          Maps <FiExternalLink size={10} />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {roomId && (
                                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-3">
                                    <span className="text-[10px] text-primary-300 font-semibold">🏠 Room Invite</span>
                                    <Link
                                      to={`/room/${roomId}`}
                                      className="px-3 py-1 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1 cursor-pointer"
                                    >
                                      Join Room &rarr;
                                    </Link>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      <span className="text-[9px] text-white/20 font-mono mt-1 px-1">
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
            <div className="p-2.5 sm:p-4 border-t border-white/5 bg-dark-950/40 flex-shrink-0 space-y-2.5">
              {/* Location Picker Popover */}
              {showLocationPicker && (
                <div className="max-w-4xl mx-auto p-3 rounded-xl bg-dark-900 border border-white/10 shadow-xl space-y-2.5 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <FiMapPin size={13} className="text-primary-400" />
                      Attach Meeting Map Location
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowLocationPicker(false)}
                      className="text-white/40 hover:text-white p-0.5 cursor-pointer"
                    >
                      <FiX size={15} />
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
                      className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-primary-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => handleLocationLookup(locationSearch)}
                      className="px-3 py-2 rounded-lg bg-primary-500/20 border border-primary-500/30 text-primary-300 hover:bg-primary-500/30 text-xs font-semibold cursor-pointer"
                    >
                      {searchingLocation ? 'Searching...' : 'Find'}
                    </button>
                    <button
                      type="button"
                      onClick={handleUseCurrentGps}
                      className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/75 hover:bg-white/10 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <FiNavigation size={12} /> My GPS
                    </button>
                  </div>

                  {locationSuggestions.length > 0 && (
                    <div className="max-h-40 overflow-y-auto space-y-1">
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
                          className="w-full text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-primary-500/15 border border-white/5 text-xs text-white/85 flex items-start gap-2 transition-colors cursor-pointer"
                        >
                          <FiMapPin size={13} className="text-primary-400 mt-0.5 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{s.name || s.formatted}</p>
                            {s.formatted && <p className="text-[10px] text-white/45 truncate">{s.formatted}</p>}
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
                      className="w-full text-left px-3 py-2 rounded-lg bg-accent-500/10 hover:bg-accent-500/20 border border-accent-500/20 text-xs text-accent-300 font-medium cursor-pointer"
                    >
                      📍 Attach &ldquo;{locationSearch.trim()}&rdquo; as Google Maps link
                    </button>
                  )}
                </div>
              )}

              {/* Selected Location Preview Chip */}
              {selectedLocation && (
                <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary-500/15 border border-primary-500/25 text-xs text-primary-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <FiMapPin size={14} className="text-primary-400 flex-shrink-0" />
                    <span className="font-semibold truncate">{selectedLocation.name}</span>
                    {selectedLocation.address && selectedLocation.address !== selectedLocation.name && (
                      <span className="text-white/50 truncate hidden sm:inline">· {selectedLocation.address}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLocation(null)}
                    className="text-white/60 hover:text-white p-0.5 cursor-pointer flex-shrink-0"
                    title="Remove attached location"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              )}

              <div className="flex gap-2 max-w-4xl mx-auto items-center">
                <button
                  type="button"
                  onClick={() => setShowLocationPicker((prev) => !prev)}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
                    showLocationPicker || selectedLocation
                      ? 'bg-primary-500/25 border-primary-500/40 text-primary-300'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                  title="Attach meeting map location"
                >
                  <FiMapPin size={16} />
                </button>
                <input
                  type="text"
                  placeholder={`Message ${activeChat.user.username}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  maxLength={1000}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-white text-xs sm:text-sm
                             placeholder-white/30 focus:outline-none focus:border-primary-500/40 focus:bg-white/8
                             transition-all"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() && !selectedLocation}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary-500/25 border border-primary-500/25 flex items-center justify-center
                             text-primary-300 hover:bg-primary-500/40 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex-shrink-0"
                >
                  <FiSend size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-grid-large">
            <div className="w-16 h-16 rounded-3xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center mb-4 text-primary-400">
              <FiMessageSquare size={32} />
            </div>
            <h3 className="font-display font-bold text-white text-xl mb-1">Your Direct Messages</h3>
            <p className="text-white/40 text-sm max-w-sm leading-relaxed">
              Select an active conversation from the sidebar or search for a user above to start chatting privately!
            </p>
          </div>
        )}
      </div>

    </div>
  );
};

export default DirectMessages;
