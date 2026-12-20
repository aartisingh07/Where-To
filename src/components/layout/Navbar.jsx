import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTheme } from '../../context/ThemeContext';
import { notificationService } from '../../services/notificationService';
import { chatService } from '../../services/chatService';
import { toast } from 'react-toastify';
import {
  Menu, X, LogOut, User, Compass, Users, Bell, Check,
  MessageSquare, Home, Sun, Moon, MapPin, BookOpen
} from 'lucide-react';
import Logo from './Logo';
import { handleAvatarError } from '../../utils/avatarHelper';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { socket } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadDMsCount, setUnreadDMsCount] = useState(0);
  const navContainerRef = useRef(null);
  const navLinkRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ x: 0, width: 0, visible: false });

  const fetchUnreadDMsCount = useCallback(async () => {
    if (!isAuthenticated || !user?._id) return;
    try {
      const data = await chatService.getUnreadCount();
      setUnreadDMsCount(data.unreadCount || 0);
    } catch (err) {
      console.error('Failed to fetch unread DMs count:', err);
    }
  }, [isAuthenticated, user?._id]);

  useEffect(() => {
    fetchUnreadDMsCount();
  }, [fetchUnreadDMsCount]);

  useEffect(() => {
    if (!socket || !user?._id) return;

    const unreadUpdateEvent = `unread-count-updated-${user._id}`;
    const dmEvent = `direct-message-${user._id}`;

    const handleUnreadUpdate = () => {
      fetchUnreadDMsCount();
    };

    const handleNewDM = (msg) => {
      fetchUnreadDMsCount();
      if (location.pathname !== '/messages' && location.pathname !== '/chats') {
        toast.info(`${msg.senderUsername || 'Someone'} sent you a message`);
      }
    };

    socket.on(unreadUpdateEvent, handleUnreadUpdate);
    socket.on(dmEvent, handleNewDM);

    return () => {
      socket.off(unreadUpdateEvent, handleUnreadUpdate);
      socket.off(dmEvent, handleNewDM);
    };
  }, [socket, user?._id, location.pathname, fetchUnreadDMsCount]);

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      setNotifications([]);
      return;
    }

    const fetchNotifications = async () => {
      try {
        const data = await notificationService.getNotifications();
        setNotifications(data);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      }
    };

    fetchNotifications();
  }, [isAuthenticated, user?._id]);

  useEffect(() => {
    if (!socket || !user?._id) return;

    const eventName = `notification-${user._id}`;
    const handleNewNotification = (notification) => {
      toast.info(`${notification.title}: ${notification.message}`);
      setNotifications((prev) => [notification, ...prev]);
    };

    socket.on(eventName, handleNewNotification);

    return () => {
      socket.off(eventName, handleNewNotification);
    };
  }, [socket, user?._id]);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleClearAll = async () => {
    try {
      await notificationService.clearNotifications();
      setNotifications([]);
    } catch (err) {
      console.error('Failed to clear notifications:', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { path: '/', label: 'Home', icon: <Home size={16} strokeWidth={1.5} /> },
    { path: '/explore', label: 'Explore', icon: <Compass size={16} strokeWidth={1.5} /> },
    { path: '/hangouts', label: 'Hangouts', icon: <Users size={16} strokeWidth={1.5} /> },
  ];

  if (isAuthenticated) {
    navLinks.push(
      { path: '/saved-places', label: 'Saved', icon: <MapPin size={16} strokeWidth={1.5} /> },
      { path: '/messages', label: 'Chats', icon: <MessageSquare size={16} strokeWidth={1.5} /> }
    );
  }

  if (!isAuthenticated) {
    navLinks.push({ path: '/guide', label: 'Guide', icon: <BookOpen size={16} strokeWidth={1.5} /> });
  }

  // Update sliding active pill indicator position using transform (GPU composited)
  useEffect(() => {
    const updatePill = () => {
      const activeEl = navLinkRefs.current[location.pathname];
      const containerEl = navContainerRef.current;
      if (activeEl && containerEl) {
        const containerRect = containerEl.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        setPillStyle({
          x: activeRect.left - containerRect.left,
          width: activeRect.width,
          visible: true,
        });
      } else {
        setPillStyle((prev) => ({ ...prev, visible: false }));
      }
    };
    const raf = requestAnimationFrame(updatePill);
    window.addEventListener('resize', updatePill);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePill);
    };
  }, [location.pathname, isAuthenticated]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-canvas border-b border-hairline-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <Logo className="w-7 h-7" />
            <span className="font-serif font-semibold text-xl tracking-tight text-ink">
              Where To?
            </span>
          </Link>

          {/* Desktop Navigation with sliding pill indicator */}
          <div ref={navContainerRef} className="hidden md:flex items-center gap-1 relative">
            <span
              aria-hidden="true"
              className="nav-active-pill absolute top-0 bottom-0 left-0 rounded-full pointer-events-none transition-transform duration-300"
              style={{
                width: `${pillStyle.width}px`,
                transform: `translate3d(${pillStyle.x}px, 0, 0)`,
                opacity: pillStyle.visible ? 1 : 0,
                transitionTimingFunction: 'var(--ease-out-gentle)',
              }}
            />
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  ref={(el) => { navLinkRefs.current[link.path] = el; }}
                  to={link.path}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors relative z-10 ${
                    active
                      ? 'text-terracotta'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                  {link.path === '/messages' && unreadDMsCount > 0 && (
                    <span
                      className="unread-dot ml-0.5"
                      aria-label={`${unreadDMsCount} unread messages`}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Theme Switch */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-[6px] border border-transparent text-ink-secondary hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              title={theme === 'dark' ? 'Switch to Daylight' : 'Switch to Evening Charcoal'}
              aria-label={theme === 'dark' ? 'Switch to Daylight' : 'Switch to Evening Charcoal'}
            >
              {theme === 'dark' ? <Sun size={17} strokeWidth={1.5} /> : <Moon size={17} strokeWidth={1.5} />}
            </button>

            {/* Notifications */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  className="relative p-2 rounded-[6px] text-ink-secondary hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell size={17} strokeWidth={1.5} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-terracotta rounded-full flex items-center justify-center text-[10px] font-bold text-onaccent leading-none">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 editorial-card p-4 shadow-sm max-h-96 overflow-y-auto animate-fade-in z-50 text-left">
                    <div className="flex justify-between items-center mb-3 pb-2 border-b border-hairline">
                      <span className="editorial-kicker text-ink">Notifications</span>
                      {notifications.length > 0 && (
                        <button
                          onClick={handleClearAll}
                          className="text-ink-muted hover:text-terracotta text-xs font-medium transition-colors cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <p className="text-ink-muted text-xs text-center py-6">Nothing new just yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {notifications.map((n) => (
                          <div
                            key={n._id}
                            className={`p-3 rounded-[6px] border text-xs flex justify-between items-start gap-2 ${
                              n.isRead
                                ? 'bg-surface-alt border-hairline opacity-75'
                                : 'bg-terracotta-soft border-terracotta-border'
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-ink truncate">{n.title}</p>
                              <p className="text-ink-secondary mt-0.5 leading-relaxed">{n.message}</p>
                              <span className="text-[10px] text-ink-muted mt-1 block font-mono">
                                {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            {!n.isRead && (
                              <button
                                onClick={() => handleMarkAsRead(n._id)}
                                className="text-olive hover:bg-olive-soft p-1 rounded-[4px] transition-colors flex-shrink-0 cursor-pointer"
                                title="Mark as read"
                              >
                                <Check size={14} strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Desktop Auth */}
            <div className="hidden md:flex items-center gap-2 pl-1">
              {isAuthenticated ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/profile"
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-[6px] text-sm border transition-colors ${
                      isActive('/profile')
                        ? 'bg-olive-soft border-olive-border text-olive'
                        : 'border-hairline bg-surface hover:bg-surface-alt text-ink'
                    }`}
                  >
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover border border-hairline"
                        onError={(e) => handleAvatarError(e, user?.username)}
                      />
                    ) : (
                      <User size={15} strokeWidth={1.5} />
                    )}
                    <span className="font-medium text-xs">{user?.username}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-[6px] text-ink-muted hover:text-terracotta hover:bg-terracotta-soft transition-colors cursor-pointer"
                    title="Log out"
                    aria-label="Log out"
                  >
                    <LogOut size={16} strokeWidth={1.5} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link to="/login" className="btn-ghost text-sm">
                    Log in
                  </Link>
                  <Link to="/register" className="btn-primary text-sm !px-4 !py-2">
                    Sign up
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-[6px] text-ink-secondary hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isMenuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {isMenuOpen && (
        <div className="md:hidden bg-surface border-t border-hairline animate-slide-down">
          <div className="px-4 py-4 space-y-1">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-[6px] text-sm font-medium transition-colors ${
                    active
                      ? 'bg-terracotta-soft text-terracotta'
                      : 'text-ink-secondary hover:text-ink hover:bg-surface-alt'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {link.icon}
                    {link.label}
                  </span>
                  {link.path === '/messages' && unreadDMsCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-terracotta" />
                  )}
                </Link>
              );
            })}

            <div className="pt-3 mt-3 border-t border-hairline">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[6px] text-sm text-ink-secondary hover:text-ink hover:bg-surface-alt transition-colors"
                  >
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover border border-hairline"
                        onError={(e) => handleAvatarError(e, user?.username)}
                      />
                    ) : (
                      <User size={16} strokeWidth={1.5} />
                    )}
                    <span>Profile</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-[6px] text-sm text-terracotta hover:bg-terracotta-soft transition-colors cursor-pointer"
                  >
                    <LogOut size={16} strokeWidth={1.5} />
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="btn-secondary text-center text-sm"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMenuOpen(false)}
                    className="btn-primary text-center text-sm"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
