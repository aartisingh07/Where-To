import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { placeService } from '../services/placeService';
import { authService } from '../services/authService';
import { memoryService } from '../services/memoryService';
import { chatService } from '../services/chatService';
import {
  User,
  Calendar,
  MapPin,
  LogOut,
  Trash2,
  Camera,
  Globe,
  Lock,
  Users,
  Image,
  ArrowLeft,
  X,
  ExternalLink,
  MessageSquare,
  Edit3,
  Eye,
  EyeOff,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { FiInstagram, FiGithub, FiLinkedin, FiTwitter } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { handleAvatarError } from '../utils/avatarHelper';

const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram', placeholder: '@username or URL', icon: FiInstagram },
  { key: 'github', label: 'GitHub', placeholder: 'username or URL', icon: FiGithub },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'in/username or URL', icon: FiLinkedin },
  { key: 'twitter', label: 'X / Twitter', placeholder: '@handle or URL', icon: FiTwitter },
  { key: 'website', label: 'Website', placeholder: 'https://your-site.com', icon: Globe },
];

const EMPTY_SOCIALS = {
  instagram: '',
  github: '',
  linkedin: '',
  twitter: '',
  website: '',
};

const normalizeSocialUrl = (platform, rawValue) => {
  const val = (rawValue || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  const clean = val.replace(/^@/, '');
  if (platform === 'instagram') {
    return val.includes('instagram.com') ? `https://${val}` : `https://instagram.com/${clean}`;
  }
  if (platform === 'github') {
    return val.includes('github.com') ? `https://${val}` : `https://github.com/${clean}`;
  }
  if (platform === 'linkedin') {
    if (val.includes('linkedin.com')) return `https://${val}`;
    return val.startsWith('in/')
      ? `https://linkedin.com/${val}`
      : `https://linkedin.com/in/${clean}`;
  }
  if (platform === 'twitter') {
    return val.includes('twitter.com') || val.includes('x.com')
      ? `https://${val}`
      : `https://x.com/${clean}`;
  }
  return `https://${val}`;
};

const Profile = () => {
  const { user, logout, updateUser } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const { userId } = useParams();

  const isOwnProfile = !userId || userId === user?._id;
  const targetProfileId = userId || user?._id;

  const [profileUser, setProfileUser] = useState(null);
  const [savedPlacesCount, setSavedPlacesCount] = useState(0);
  const [friends, setFriends] = useState([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [friendSearch, setFriendSearch] = useState('');
  const [showFriendsModal, setShowFriendsModal] = useState(false);

  // Delete Account & OTP Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteStep, setDeleteStep] = useState('confirm');
  const [deleteOtp, setDeleteOtp] = useState(['', '', '', '', '', '']);
  const [sendingDeleteOtp, setSendingDeleteOtp] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteOtpInputs = useRef([]);

  // Memories State
  const [memories, setMemories] = useState([]);
  const [loadingMemories, setLoadingMemories] = useState(true);

  // Edit Profile Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    username: '',
    bio: '',
    location: '',
    isLocationPublic: true,
    socialLinks: { ...EMPTY_SOCIALS },
  });
  const [editPhoto, setEditPhoto] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Upload Memory State
  const [newPhoto, setNewPhoto] = useState(null);
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Chat Connection/Relationship State (when viewing another user)
  const [relationship, setRelationship] = useState(null);
  const [renderNow] = useState(() => Date.now());

  const openEditModal = () => {
    if (!profileUser) return;
    setEditForm({
      name: profileUser.name || '',
      username: profileUser.username || '',
      bio: profileUser.bio || '',
      location: profileUser.location || '',
      isLocationPublic: profileUser.isLocationPublic !== false,
      socialLinks: {
        ...EMPTY_SOCIALS,
        ...(profileUser.socialLinks || {}),
      },
    });
    setEditPhoto(null);
    setEditPhotoPreview(profileUser.avatar || '');
    setIsEditModalOpen(true);
  };

  const getUsernameLockStatus = () => {
    if (!profileUser?.lastUsernameChange) return { locked: false };
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const elapsed = renderNow - new Date(profileUser.lastUsernameChange).getTime();
    if (elapsed < thirtyDaysMs) {
      const nextDate = new Date(new Date(profileUser.lastUsernameChange).getTime() + thirtyDaysMs);
      const daysLeft = Math.ceil((thirtyDaysMs - elapsed) / (24 * 60 * 60 * 1000));
      return { locked: true, daysLeft, nextDate: nextDate.toLocaleDateString() };
    }
    return { locked: false };
  };

  const lockStatus = getUsernameLockStatus();

  const loadProfileData = async () => {
    if (!targetProfileId) return;
    try {
      const [profileData, placesData] = await Promise.all([
        authService.getUserProfile(targetProfileId),
        isOwnProfile ? placeService.getSavedPlaces().catch(() => null) : Promise.resolve(null),
      ]);

      setProfileUser({
        ...profileData,
        ...(isOwnProfile && user?.email ? { email: user.email } : {}),
        ...(isOwnProfile && user?.lastUsernameChange
          ? { lastUsernameChange: user.lastUsernameChange }
          : {}),
      });
      setFriends(profileData.friends || []);
      setFriendsCount(profileData.friendsCount ?? (profileData.friends?.length || 0));
      setSavedPlacesCount(
        isOwnProfile && Array.isArray(placesData)
          ? placesData.length
          : profileData.savedPlacesCount || 0
      );
    } catch (err) {
      console.error('Failed to load profile details:', err);
      toast.error('Failed to load user profile');
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    authService
      .getUserProfile(targetProfileId)
      .then(async (profileData) => {
        if (!active) return;
        let count = profileData.savedPlacesCount || 0;
        if (isOwnProfile) {
          const places = await placeService.getSavedPlaces().catch(() => null);
          if (active && Array.isArray(places)) count = places.length;
        }
        if (!active) return;
        setProfileUser({
          ...profileData,
          ...(isOwnProfile && user?.email ? { email: user.email } : {}),
          ...(isOwnProfile && user?.lastUsernameChange
            ? { lastUsernameChange: user.lastUsernameChange }
            : {}),
        });
        setFriends(profileData.friends || []);
        setFriendsCount(profileData.friendsCount ?? (profileData.friends?.length || 0));
        setSavedPlacesCount(count);
      })
      .catch((err) => {
        console.error('Failed to load profile details:', err);
        if (active) toast.error('Failed to load user profile');
      });
    return () => {
      active = false;
    };
  }, [user, targetProfileId, isOwnProfile]);

  useEffect(() => {
    if (isOwnProfile || !userId) return;
    let active = true;
    chatService
      .getRelationships()
      .then((data) => {
        if (!active) return;
        setRelationship(data?.[userId] || { status: 'none', requestId: null });
      })
      .catch((err) => {
        console.error('Failed to fetch relationship:', err);
      });
    return () => {
      active = false;
    };
  }, [userId, isOwnProfile]);

  useEffect(() => {
    if (!targetProfileId) return;
    let active = true;
    memoryService
      .getMemories(targetProfileId)
      .then((data) => {
        if (active) setMemories(data || []);
      })
      .catch((err) => {
        console.error('Failed to load memories:', err);
        if (active) toast.error('Failed to load memories');
      })
      .finally(() => {
        if (active) setLoadingMemories(false);
      });
    return () => {
      active = false;
    };
  }, [targetProfileId]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);

    try {
      const formData = new FormData();
      formData.append('name', editForm.name);
      formData.append('username', editForm.username);
      formData.append('bio', editForm.bio);
      formData.append('location', editForm.location);
      formData.append('isLocationPublic', String(editForm.isLocationPublic));
      formData.append('socialLinks', JSON.stringify(editForm.socialLinks));
      if (editPhoto) {
        formData.append('photo', editPhoto);
      }

      const updatedUser = await authService.updateProfile(formData);
      updateUser(updatedUser);
      if (socket && socket.connected) {
        socket.emit('update-user-profile');
      }
      setProfileUser((prev) => ({
        ...(prev || {}),
        ...updatedUser,
      }));
      toast.success('Profile updated!');
      setIsEditModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveConnection = async () => {
    if (
      !window.confirm(
        'Are you sure you want to remove this user from your chats? This will clear your chat history and you will no longer receive any messages from them.'
      )
    )
      return;
    try {
      await chatService.removeConnection(profileUser._id);
      setRelationship({ status: 'none', requestId: null });
      toast.success('Removed user from chats successfully');
      navigate('/messages');
    } catch {
      toast.error('Failed to remove user from chats');
    }
  };

  const handleSendChatRequest = async () => {
    if (!profileUser?._id) return;
    try {
      const res = await chatService.sendRequest(profileUser._id);
      setRelationship({ status: 'pending_sent', requestId: res._id });
      toast.success('Chat request sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send chat request');
    }
  };

  const handleAcceptChatRequest = async () => {
    if (!relationship?.requestId) return;
    try {
      await chatService.handleRequest(relationship.requestId, 'accept');
      setRelationship((prev) => ({ ...prev, status: 'accepted' }));
      toast.success('Chat request accepted!');
      loadProfileData();
    } catch {
      toast.error('Failed to accept chat request');
    }
  };

  const resetDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteStep('confirm');
    setDeleteOtp(['', '', '', '', '', '']);
  };

  const handleRequestDeleteOtp = async () => {
    try {
      setSendingDeleteOtp(true);
      const data = await authService.sendDeleteAccountOTP();
      toast.success(data.message || 'Verification code sent to your email');
      setDeleteOtp(['', '', '', '', '', '']);
      setDeleteStep('otp');
      setTimeout(() => deleteOtpInputs.current[0]?.focus(), 100);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to send verification code');
    } finally {
      setSendingDeleteOtp(false);
    }
  };

  const handleDeleteOtpChange = (index, value) => {
    const v = value.replace(/\D/g, '');
    if (!v && !deleteOtp[index]) return;
    const nextOtp = [...deleteOtp];
    nextOtp[index] = v.slice(-1);
    setDeleteOtp(nextOtp);
    if (v && index < 5) deleteOtpInputs.current[index + 1]?.focus();
  };

  const handleDeleteOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (deleteOtp[index]) {
        const nextOtp = [...deleteOtp];
        nextOtp[index] = '';
        setDeleteOtp(nextOtp);
      } else if (index > 0) {
        deleteOtpInputs.current[index - 1]?.focus();
      }
    }
  };

  const handleDeleteOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const nextOtp = ['', '', '', '', '', ''];
    pasted.split('').forEach((char, i) => {
      nextOtp[i] = char;
    });
    setDeleteOtp(nextOtp);
    deleteOtpInputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleDeleteAccount = async (e) => {
    if (e) e.preventDefault();
    const fullCode = deleteOtp.join('');
    if (fullCode.length < 6) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }

    try {
      setDeleting(true);
      await authService.deleteAccount(fullCode);
      toast.success('Account and all associated data successfully deleted');
      resetDeleteModal();
      logout();
      navigate('/');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to delete account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewPhoto(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUploadMemory = async (e) => {
    e.preventDefault();
    if (!newPhoto) {
      toast.warn('Please select a photo first');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('photo', newPhoto);
    formData.append('caption', caption);
    formData.append('visibility', visibility);

    try {
      const created = await memoryService.uploadMemory(formData);
      setMemories((prev) => [created, ...prev]);
      toast.success('Memory uploaded!');
      setNewPhoto(null);
      setCaption('');
      setVisibility('public');
      setPreviewUrl('');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to upload memory');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMemory = async (memoryId) => {
    if (!window.confirm('Are you sure you want to delete this memory?')) return;
    try {
      await memoryService.deleteMemory(memoryId);
      setMemories((prev) => prev.filter((m) => m._id !== memoryId));
      toast.success('Memory removed');
    } catch (err) {
      console.error(err);
      toast.error('Could not delete memory');
    }
  };

  if (!user || !profileUser) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-terracotta-border border-t-terracotta rounded-full animate-spin" />
      </div>
    );
  }

  const memberSince = profileUser.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Member';

  const activeSocials = SOCIAL_PLATFORMS.filter((p) =>
    Boolean(profileUser.socialLinks?.[p.key]?.trim())
  );

  const filteredFriends = friends.filter((f) => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (f.username || '').toLowerCase().includes(q) || (f.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-canvas pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Back navigation button (when viewing other users) */}
        {!isOwnProfile && (
          <div className="animate-fade-in">
            <button onClick={() => navigate(-1)} className="btn-secondary text-xs">
              <ArrowLeft size={14} strokeWidth={1.5} /> Back
            </button>
          </div>
        )}

        {/* ─── EDITORIAL PROFILE HERO CARD ─── */}
        <div className="editorial-card overflow-hidden animate-fade-in">
          {/* Warm Stationery Cover Band with fine topographic SVG contours */}
          <div className="h-28 sm:h-36 bg-surface-alt border-b border-hairline relative overflow-hidden">
            <svg
              className="absolute inset-0 w-full h-full text-hairline-strong opacity-60 pointer-events-none"
              viewBox="0 0 800 160"
              preserveAspectRatio="none"
            >
              <path
                d="M0,110 Q200,50 400,105 T800,85"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
              <path
                d="M0,135 Q250,80 480,125 T800,105"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.75"
              />
              <circle cx="680" cy="48" r="28" fill="none" stroke="currentColor" strokeWidth="0.75" />
            </svg>
          </div>

          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            {/* Avatar + Top Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-6 relative z-10">
              <div className="flex items-end gap-4">
                <div className="relative flex-shrink-0">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-surface p-1 border border-hairline-strong">
                    <div className="w-full h-full rounded-full bg-surface-alt flex items-center justify-center overflow-hidden">
                      {profileUser.avatar ? (
                        <img
                          src={profileUser.avatar}
                          alt={profileUser.username}
                          className="w-full h-full object-cover"
                          onError={(e) => handleAvatarError(e, profileUser.username)}
                        />
                      ) : (
                        <User size={38} strokeWidth={1.5} className="text-ink-muted" />
                      )}
                    </div>
                  </div>
                  <div
                    className="absolute bottom-1.5 right-1.5 w-4 h-4 bg-olive rounded-full border-2 border-surface"
                    title="Active"
                  />
                </div>

                <div className="pb-1 min-w-0">
                  <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-ink leading-tight truncate">
                    {profileUser.name || `@${profileUser.username}`}
                  </h1>
                  <p className="text-sm text-terracotta font-medium">@{profileUser.username}</p>
                  {isOwnProfile && profileUser.email && (
                    <p className="text-xs text-ink-muted truncate mt-0.5">{profileUser.email}</p>
                  )}
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {isOwnProfile ? (
                  <button onClick={openEditModal} className="btn-primary text-xs">
                    <Edit3 size={14} strokeWidth={1.5} />
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {relationship?.status === 'accepted' && (
                      <>
                        <button
                          onClick={() => navigate(`/messages?userId=${profileUser._id}`)}
                          className="btn-primary text-xs"
                        >
                          <MessageSquare size={14} strokeWidth={1.5} />
                          Message in DM
                        </button>
                        <button
                          onClick={handleRemoveConnection}
                          className="px-3.5 py-2 rounded-md bg-terracotta-soft border border-terracotta-border text-terracotta hover:bg-terracotta hover:text-onaccent text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 size={13} strokeWidth={1.5} />
                          Remove Friend
                        </button>
                      </>
                    )}
                    {relationship?.status === 'none' && (
                      <button onClick={handleSendChatRequest} className="btn-primary text-xs">
                        <Users size={14} strokeWidth={1.5} />
                        Add Friend (Send Chat Request)
                      </button>
                    )}
                    {relationship?.status === 'pending_sent' && (
                      <span className="badge-neutral px-3.5 py-2">Chat Request Sent</span>
                    )}
                    {relationship?.status === 'pending_received' && (
                      <button onClick={handleAcceptChatRequest} className="btn-olive text-xs">
                        Accept Friend Request
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Meta Info Row: Location + Social Links */}
            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              {profileUser.location ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-alt border border-hairline text-xs text-ink">
                  <MapPin size={13} strokeWidth={1.5} className="text-terracotta" />
                  <span>{profileUser.location}</span>
                  {isOwnProfile && (
                    <span
                      className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                        profileUser.isLocationPublic !== false
                          ? 'bg-olive-soft text-olive'
                          : 'bg-terracotta-soft text-terracotta'
                      }`}
                      title={
                        profileUser.isLocationPublic !== false
                          ? 'Visible on your public profile'
                          : 'Hidden from other users'
                      }
                    >
                      {profileUser.isLocationPublic !== false ? (
                        <>
                          <Eye size={10} strokeWidth={1.5} /> Public
                        </>
                      ) : (
                        <>
                          <EyeOff size={10} strokeWidth={1.5} /> Private
                        </>
                      )}
                    </span>
                  )}
                </div>
              ) : isOwnProfile ? (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface hover:bg-surface-alt border border-dashed border-hairline-strong text-xs text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <MapPin size={12} strokeWidth={1.5} /> + Add location
                </button>
              ) : null}

              {/* Social Links Pills */}
              {activeSocials.map((platform) => {
                const Icon = platform.icon;
                const url = normalizeSocialUrl(platform.key, profileUser.socialLinks[platform.key]);
                return (
                  <a
                    key={platform.key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-alt border border-hairline text-ink hover:border-terracotta hover:text-terracotta text-xs font-medium transition-colors"
                  >
                    <Icon size={13} strokeWidth={1.5} />
                    <span>{platform.label}</span>
                    <ExternalLink size={10} strokeWidth={1.5} className="opacity-70" />
                  </a>
                );
              })}

              {isOwnProfile && activeSocials.length === 0 && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface hover:bg-surface-alt border border-dashed border-hairline-strong text-xs text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <Globe size={12} strokeWidth={1.5} /> + Add social links
                </button>
              )}
            </div>

            {/* About Me Bio */}
            {profileUser.bio && (
              <div className="editorial-card-alt p-4 mb-6">
                <span className="editorial-kicker block mb-1.5">About</span>
                <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {profileUser.bio}
                </p>
              </div>
            )}

            {/* 3-Column Stats Bar */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setShowFriendsModal(true)}
                className="editorial-card-alt p-3.5 sm:p-4 hover:border-terracotta-border transition-colors text-center cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center mx-auto mb-2 text-terracotta">
                  <Users size={15} strokeWidth={1.5} />
                </div>
                <p className="text-ink font-serif font-semibold text-lg sm:text-xl leading-none">
                  {friendsCount}
                </p>
                <p className="editorial-kicker mt-1.5">Friends</p>
              </button>

              <Link
                to={isOwnProfile ? '/saved-places' : '#'}
                onClick={(e) => {
                  if (!isOwnProfile) e.preventDefault();
                }}
                className="editorial-card-alt p-3.5 sm:p-4 hover:border-olive-border transition-colors text-center"
              >
                <div className="w-8 h-8 rounded-md bg-olive-soft border border-olive-border flex items-center justify-center mx-auto mb-2 text-olive">
                  <MapPin size={15} strokeWidth={1.5} />
                </div>
                <p className="text-ink font-serif font-semibold text-lg sm:text-xl leading-none">
                  {savedPlacesCount}
                </p>
                <p className="editorial-kicker mt-1.5">Saved Spots</p>
              </Link>

              <div className="editorial-card-alt p-3.5 sm:p-4 text-center">
                <div className="w-8 h-8 rounded-md bg-surface border border-hairline flex items-center justify-center mx-auto mb-2 text-ink-secondary">
                  <Calendar size={15} strokeWidth={1.5} />
                </div>
                <p className="text-ink font-serif font-semibold text-xs sm:text-sm truncate mt-0.5">
                  {memberSince}
                </p>
                <p className="editorial-kicker mt-1.5">Joined</p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── MAIN BODY GRID ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: Friends List & Account Actions */}
          <div className="lg:col-span-4 space-y-6">
            {/* Friends Card */}
            <div className="editorial-card p-5 animate-fade-in">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
                <h2 className="font-serif font-semibold text-base text-ink flex items-center gap-2">
                  <Users className="text-terracotta" size={16} strokeWidth={1.5} />
                  Friends
                  <span className="badge-neutral">{friendsCount}</span>
                </h2>
                {friends.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowFriendsModal(true)}
                    className="text-xs text-terracotta hover:underline font-medium cursor-pointer"
                  >
                    View all
                  </button>
                )}
              </div>

              {friends.length === 0 ? (
                <div className="editorial-card-alt text-center py-6 px-4">
                  <p className="text-ink-secondary text-xs mb-3">
                    {isOwnProfile
                      ? 'No friends yet — accept or send chat requests to connect!'
                      : 'No friends listed yet'}
                  </p>
                  {isOwnProfile && (
                    <Link to="/chats" className="btn-secondary text-xs py-1.5 px-3">
                      <MessageSquare size={12} strokeWidth={1.5} /> Find Friends in Chats
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.slice(0, 5).map((friend) => (
                    <Link
                      key={friend._id}
                      to={`/profile/${friend._id}`}
                      className="flex items-center gap-3 p-2.5 rounded-md bg-surface-alt hover:bg-surface-hover border border-hairline hover:border-terracotta-border transition-colors group"
                    >
                      <div className="w-9 h-9 rounded-full bg-surface border border-hairline overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {friend.avatar ? (
                          <img
                            src={friend.avatar}
                            alt={friend.username}
                            className="w-full h-full object-cover"
                            onError={(e) => handleAvatarError(e, friend.username)}
                          />
                        ) : (
                          <User size={15} strokeWidth={1.5} className="text-ink-muted" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-ink truncate group-hover:text-terracotta transition-colors">
                          {friend.name || friend.username}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">@{friend.username}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Account Actions (Only for own profile) */}
            {isOwnProfile && (
              <div className="editorial-card p-5 animate-fade-in">
                <h2 className="font-serif font-semibold text-base text-ink mb-4 pb-3 border-b border-hairline flex items-center gap-2">
                  <Lock className="text-terracotta" size={15} strokeWidth={1.5} />
                  Account
                </h2>
                <div className="space-y-2.5">
                  <button onClick={handleLogout} className="btn-secondary w-full py-2.5 text-xs">
                    <LogOut size={14} strokeWidth={1.5} />
                    Log out
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="w-full py-2.5 px-4 rounded-md border border-terracotta-border bg-terracotta-soft hover:bg-terracotta text-terracotta hover:text-onaccent font-medium text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                    Delete Account
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Trip Memories Diary */}
          <div className="lg:col-span-8">
            <div className="editorial-card p-6 animate-fade-in">
              <div className="flex items-center justify-between mb-6 pb-3.5 border-b border-hairline">
                <h2 className="font-serif font-semibold text-xl text-ink flex items-center gap-2">
                  <Camera className="text-terracotta" size={18} strokeWidth={1.5} />
                  Trip Memories Diary
                </h2>
                <span className="editorial-kicker">{memories.length} entries</span>
              </div>

              {/* Photo Uploader Form (Only for own profile) */}
              {isOwnProfile && (
                <form
                  onSubmit={handleUploadMemory}
                  className="editorial-card-alt p-4 mb-8 space-y-4"
                >
                  <span className="editorial-kicker block">Share a New Memory</span>

                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <label className="w-full sm:w-48 h-32 rounded-md border border-dashed border-hairline-strong hover:border-terracotta bg-surface transition-colors flex flex-col items-center justify-center cursor-pointer relative overflow-hidden group">
                      {previewUrl ? (
                        <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <Image
                            size={22}
                            strokeWidth={1.5}
                            className="text-ink-muted group-hover:text-terracotta transition-colors mb-2"
                          />
                          <span className="text-xs text-ink-muted font-medium">Select photo</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    <div className="flex-1 w-full space-y-3">
                      <input
                        type="text"
                        placeholder="Write a caption from the trip..."
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        className="input-field py-2.5 text-xs"
                      />

                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={visibility}
                          onChange={(e) => setVisibility(e.target.value)}
                          className="input-field flex-1 py-2 text-xs cursor-pointer"
                        >
                          <option value="public">Public (Everyone)</option>
                          <option value="connections">Connections Only</option>
                          <option value="private">Private (Only Me)</option>
                        </select>

                        <button
                          type="submit"
                          disabled={uploading || !newPhoto}
                          className="btn-primary text-xs px-4 py-2 flex-shrink-0"
                        >
                          {uploading ? 'Uploading...' : 'Upload Memory'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* Memories Grid list */}
              {loadingMemories ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-48 bg-surface-alt border border-hairline rounded-md animate-pulse"
                    />
                  ))}
                </div>
              ) : memories.length === 0 ? (
                <div className="text-center py-12 editorial-card-alt">
                  <Image
                    className="text-ink-muted mx-auto mb-3"
                    size={30}
                    strokeWidth={1.5}
                  />
                  <p className="text-ink-secondary text-sm">No trip memories shared yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {memories.map((memory) => (
                    <div
                      key={memory._id}
                      className="editorial-card-alt p-3 group relative flex flex-col justify-between overflow-hidden"
                    >
                      <div className="relative aspect-video rounded-sm overflow-hidden mb-3 bg-surface border border-hairline">
                        <img
                          src={memory.imageUrl}
                          alt={memory.caption || 'Trip memory'}
                          className="w-full h-full object-cover"
                        />

                        <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface/95 border border-hairline text-[10px] text-ink font-medium uppercase tracking-wider">
                          {memory.visibility === 'public' && (
                            <>
                              <Globe size={10} strokeWidth={1.5} className="text-olive" /> Public
                            </>
                          )}
                          {memory.visibility === 'connections' && (
                            <>
                              <Users size={10} strokeWidth={1.5} className="text-terracotta" />{' '}
                              Friends
                            </>
                          )}
                          {memory.visibility === 'private' && (
                            <>
                              <Lock size={10} strokeWidth={1.5} className="text-ink-secondary" />{' '}
                              Private
                            </>
                          )}
                        </div>

                        {isOwnProfile && (
                          <button
                            onClick={() => handleDeleteMemory(memory._id)}
                            className="absolute top-2 right-2 p-1.5 rounded-sm bg-surface/95 border border-terracotta-border text-terracotta hover:bg-terracotta hover:text-onaccent opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                            title="Delete Memory"
                            aria-label="Delete memory"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                          </button>
                        )}
                      </div>

                      <div className="px-1 flex-1 flex flex-col justify-between">
                        <p className="text-ink text-xs leading-relaxed line-clamp-2">
                          {memory.caption || (
                            <span className="text-ink-muted italic">No caption</span>
                          )}
                        </p>
                        <p className="text-[11px] text-ink-muted mt-2.5 font-mono">
                          {new Date(memory.createdAt).toLocaleDateString([], { dateStyle: 'medium' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Friends Modal */}
      {showFriendsModal && (
        <div className="modal-backdrop">
          <div className="editorial-card w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-hairline mb-4">
              <h3 className="font-serif font-semibold text-lg text-ink flex items-center gap-2">
                <Users className="text-terracotta" size={18} strokeWidth={1.5} />
                Friends ({friendsCount})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowFriendsModal(false);
                  setFriendSearch('');
                }}
                className="text-ink-muted hover:text-ink p-1 cursor-pointer"
                aria-label="Close friends modal"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {friends.length > 0 && (
              <div className="relative mb-3">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  size={14}
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  placeholder="Search friends by name or @username..."
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  className="input-field pl-9 py-2 text-xs"
                />
              </div>
            )}

            <div className="max-h-80 overflow-y-auto space-y-2">
              {filteredFriends.length === 0 ? (
                <p className="text-center text-ink-muted text-xs py-8">
                  {friends.length === 0 ? 'No friends yet' : 'No matching friends found'}
                </p>
              ) : (
                filteredFriends.map((friend) => (
                  <Link
                    key={friend._id}
                    to={`/profile/${friend._id}`}
                    onClick={() => {
                      setShowFriendsModal(false);
                      setFriendSearch('');
                    }}
                    className="editorial-card-alt flex items-center justify-between gap-3 p-3 hover:border-terracotta-border transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-surface border border-hairline overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {friend.avatar ? (
                          <img
                            src={friend.avatar}
                            alt={friend.username}
                            className="w-full h-full object-cover"
                            onError={(e) => handleAvatarError(e, friend.username)}
                          />
                        ) : (
                          <User size={16} strokeWidth={1.5} className="text-ink-muted" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {friend.name || friend.username}
                        </p>
                        <p className="text-xs text-terracotta truncate">@{friend.username}</p>
                      </div>
                    </div>
                    <span className="text-xs text-ink-muted">View &rarr;</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation & OTP Modal */}
      {showDeleteModal && (
        <div className="modal-backdrop">
          <div className="editorial-card border-terracotta-border p-6 max-w-md w-full animate-fade-in relative">
            <button
              onClick={resetDeleteModal}
              disabled={deleting || sendingDeleteOtp}
              className="absolute top-4 right-4 text-ink-muted hover:text-ink transition-colors cursor-pointer p-1 disabled:opacity-40"
              aria-label="Close modal"
            >
              <X size={18} strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-2 text-terracotta mb-2">
              <AlertTriangle size={18} strokeWidth={1.5} />
              <span className="editorial-kicker text-terracotta">Irreversible Action</span>
            </div>
            <h3 className="font-serif font-semibold text-ink text-xl mb-2">
              Permanent Account Deletion
            </h3>

            {deleteStep === 'confirm' ? (
              <>
                <p className="text-ink-secondary text-sm mb-6 leading-relaxed">
                  Are you sure you want to delete your account? This action is{' '}
                  <strong className="text-ink">irreversible</strong> and will permanently remove
                  your profile, saved places, direct messages, chat connections, rooms, outing
                  plans, memories, and notifications.
                </p>
                <div className="flex gap-3 justify-end pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={resetDeleteModal}
                    disabled={sendingDeleteOtp}
                    className="btn-secondary text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestDeleteOtp}
                    disabled={sendingDeleteOtp}
                    className="btn-primary text-sm"
                  >
                    {sendingDeleteOtp ? 'Sending OTP...' : 'Continue & Send OTP'}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-5">
                <p className="text-ink-secondary text-xs leading-relaxed">
                  Enter the 6-digit verification code sent to{' '}
                  <span className="text-terracotta font-medium">{profileUser?.email}</span> to
                  permanently delete your account.
                </p>

                <div className="flex justify-center gap-2" onPaste={handleDeleteOtpPaste}>
                  {deleteOtp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => (deleteOtpInputs.current[i] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDeleteOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleDeleteOtpKeyDown(i, e)}
                      className={`w-11 h-12 rounded-md text-center text-lg font-serif font-semibold bg-surface-alt border-2 text-ink outline-none transition-colors ${
                        digit
                          ? 'border-terracotta bg-terracotta-soft'
                          : 'border-hairline-strong focus:border-terracotta'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={handleRequestDeleteOtp}
                    disabled={sendingDeleteOtp || deleting}
                    className="text-xs text-ink-secondary hover:text-terracotta transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {sendingDeleteOtp ? 'Resending...' : 'Resend code'}
                  </button>

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={resetDeleteModal}
                      disabled={deleting}
                      className="btn-secondary text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleting || deleteOtp.join('').length < 6}
                      className="btn-primary text-xs"
                    >
                      {deleting ? 'Deleting...' : 'Verify & Delete'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {isEditModalOpen && (
        <div className="modal-backdrop">
          <div className="editorial-card w-full max-w-lg p-6 animate-fade-in relative text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-hairline mb-6">
              <div>
                <span className="editorial-kicker block">Settings</span>
                <h3 className="font-serif font-semibold text-xl text-ink">Edit Profile</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-ink-muted hover:text-ink transition-colors cursor-pointer p-1"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Photo Selector */}
              <div className="flex flex-col items-center gap-2.5">
                <div
                  className="relative group cursor-pointer"
                  onClick={() => document.getElementById('avatar-upload-input').click()}
                >
                  <div className="w-20 h-20 rounded-full border border-hairline-strong p-0.5 bg-surface">
                    <div className="w-full h-full rounded-full bg-surface-alt flex items-center justify-center overflow-hidden">
                      {editPhotoPreview ? (
                        <img
                          src={editPhotoPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => handleAvatarError(e, editForm.username)}
                        />
                      ) : (
                        <User size={30} strokeWidth={1.5} className="text-ink-muted" />
                      )}
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-ink/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera size={18} strokeWidth={1.5} className="text-onaccent" />
                  </div>
                </div>
                <span className="text-xs text-ink-muted">Click photo to upload a new image</span>
                <input
                  id="avatar-upload-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setEditPhoto(file);
                      setEditPhotoPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </div>

              {/* Name & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-kicker block mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your name"
                    className="input-field py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="editorial-kicker block mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    disabled={lockStatus.locked}
                    value={editForm.username}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        username: e.target.value.replace(/[^a-zA-Z0-9._]/g, ''),
                      }))
                    }
                    placeholder="username"
                    className={`input-field py-2.5 text-sm ${
                      lockStatus.locked ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  />
                </div>
              </div>
              {lockStatus.locked ? (
                <p className="text-xs text-terracotta -mt-2 leading-relaxed">
                  Username locked for {lockStatus.daysLeft} more days (until {lockStatus.nextDate}).
                </p>
              ) : (
                <p className="text-[11px] text-ink-muted -mt-2 leading-relaxed">
                  Username can only be changed once a month (letters, numbers, periods, underscores).
                </p>
              )}

              {/* Location & Public/Private Toggle */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="editorial-kicker">Location</label>
                  <div className="inline-flex rounded-sm bg-surface-alt border border-hairline p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, isLocationPublic: true }))}
                      className={`px-2.5 py-1 rounded-sm text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                        editForm.isLocationPublic
                          ? 'bg-olive-soft text-olive'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Eye size={11} strokeWidth={1.5} /> Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, isLocationPublic: false }))}
                      className={`px-2.5 py-1 rounded-sm text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                        !editForm.isLocationPublic
                          ? 'bg-terracotta-soft text-terracotta'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <EyeOff size={11} strokeWidth={1.5} /> Private
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <MapPin
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                    size={15}
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    maxLength={100}
                    value={editForm.location}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Mumbai, Maharashtra"
                    className="input-field pl-10 py-2.5 text-sm"
                  />
                </div>
                <p className="text-[11px] text-ink-muted mt-1.5">
                  {editForm.isLocationPublic
                    ? 'Visible on your public profile.'
                    : 'Private: only you can see your location.'}
                </p>
              </div>

              {/* Social Links */}
              <div>
                <label className="editorial-kicker block mb-2">Social Links</label>
                <div className="space-y-2.5">
                  {SOCIAL_PLATFORMS.map((platform) => {
                    const Icon = platform.icon;
                    return (
                      <div key={platform.key} className="relative flex items-center">
                        <div className="absolute left-3.5 text-ink-muted pointer-events-none">
                          <Icon size={14} strokeWidth={1.5} />
                        </div>
                        <input
                          type="text"
                          maxLength={200}
                          value={editForm.socialLinks[platform.key] || ''}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              socialLinks: {
                                ...prev.socialLinks,
                                [platform.key]: e.target.value,
                              },
                            }))
                          }
                          placeholder={`${platform.label}: ${platform.placeholder}`}
                          className="input-field pl-10 py-2 text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* About Me */}
              <div>
                <label className="editorial-kicker flex justify-between mb-2">
                  <span>About Me</span>
                  <span
                    className={
                      editForm.bio.length > 300 ? 'text-terracotta font-bold' : 'text-ink-muted'
                    }
                  >
                    {editForm.bio.length} / 300
                  </span>
                </label>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bio: e.target.value }))}
                  placeholder="Tell friends about yourself, favorite spots, or hangout vibes..."
                  rows={3}
                  maxLength={300}
                  className="input-field py-2.5 resize-none text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-hairline mt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="btn-secondary flex-1 py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary flex-1 py-2.5 text-sm"
                >
                  {savingProfile ? (
                    <div className="w-4 h-4 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
                  ) : (
                    'Save Changes'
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

export default Profile;
