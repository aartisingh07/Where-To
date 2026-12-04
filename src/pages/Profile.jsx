import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { placeService } from '../services/placeService';
import { authService } from '../services/authService';
import { memoryService } from '../services/memoryService';
import { chatService } from '../services/chatService';
import {
  FiUser, FiCalendar, FiMapPin, FiLogOut, FiTrash2,
  FiCamera, FiGlobe, FiLock, FiUsers, FiImage, FiArrowLeft, FiX,
  FiInstagram, FiGithub, FiLinkedin, FiTwitter, FiExternalLink,
  FiMessageSquare, FiEdit3, FiEye, FiEyeOff, FiSearch
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { handleAvatarError } from '../utils/avatarHelper';

const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram', placeholder: '@username or URL', icon: FiInstagram, color: 'text-pink-400 border-pink-500/25 bg-pink-500/10 hover:bg-pink-500/20' },
  { key: 'github', label: 'GitHub', placeholder: 'username or URL', icon: FiGithub, color: 'text-slate-200 border-white/15 bg-white/5 hover:bg-white/15' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'in/username or URL', icon: FiLinkedin, color: 'text-sky-400 border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20' },
  { key: 'twitter', label: 'X / Twitter', placeholder: '@handle or URL', icon: FiTwitter, color: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20' },
  { key: 'website', label: 'Website', placeholder: 'https://your-site.com', icon: FiGlobe, color: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/20' },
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
    return val.startsWith('in/') ? `https://linkedin.com/${val}` : `https://linkedin.com/in/${clean}`;
  }
  if (platform === 'twitter') {
    return val.includes('twitter.com') || val.includes('x.com') ? `https://${val}` : `https://x.com/${clean}`;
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
        ...(isOwnProfile && user?.lastUsernameChange ? { lastUsernameChange: user.lastUsernameChange } : {}),
      });
      setFriends(profileData.friends || []);
      setFriendsCount(profileData.friendsCount ?? (profileData.friends?.length || 0));
      setSavedPlacesCount(
        isOwnProfile && Array.isArray(placesData)
          ? placesData.length
          : (profileData.savedPlacesCount || 0)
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
          ...(isOwnProfile && user?.lastUsernameChange ? { lastUsernameChange: user.lastUsernameChange } : {}),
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
      toast.success('Profile updated successfully! 🎉');
      setIsEditModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveConnection = async () => {
    if (!window.confirm('Are you sure you want to remove this user from your chats? This will clear your chat history and you will no longer receive any messages from them.')) return;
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
    pasted.split('').forEach((char, i) => { nextOtp[i] = char; });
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
      toast.success('Memory uploaded successfully!');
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
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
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

  const activeSocials = SOCIAL_PLATFORMS.filter(
    (p) => Boolean(profileUser.socialLinks?.[p.key]?.trim())
  );

  const filteredFriends = friends.filter((f) => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (f.username || '').toLowerCase().includes(q) ||
      (f.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-dark-900 bg-grid pt-24 pb-16 px-4">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Back navigation button (when viewing other users) */}
        {!isOwnProfile && (
          <div className="animate-fade-in">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white/80 hover:text-white text-xs font-semibold transition-all cursor-pointer"
            >
              <FiArrowLeft size={14} /> Back
            </button>
          </div>
        )}

        {/* ─── REDESIGNED PROFILE HERO CARD ─── */}
        <div className="glass-card overflow-hidden border border-white/10 shadow-2xl animate-slide-up">
          {/* Gradient Banner */}
          <div className="h-28 sm:h-36 bg-gradient-to-r from-primary-500/25 via-accent-500/20 to-cyan-500/20 relative">
            <div className="absolute inset-0 bg-grid opacity-40" />
          </div>

          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            {/* Avatar + Top Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-5 relative z-10">
              <div className="flex items-end gap-4">
                <div className="relative">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-primary-500 via-accent-500 to-cyan-400 p-1 shadow-glow-purple">
                    <div className="w-full h-full rounded-full bg-dark-900 flex items-center justify-center overflow-hidden">
                      {profileUser.avatar ? (
                        <img
                          src={profileUser.avatar}
                          alt={profileUser.username}
                          className="w-full h-full object-cover"
                          onError={(e) => handleAvatarError(e, profileUser.username)}
                        />
                      ) : (
                        <FiUser size={40} className="text-white/40" />
                      )}
                    </div>
                  </div>
                  <div className="absolute bottom-1 right-1 w-5 h-5 bg-neon-green rounded-full border-2 border-dark-900" title="Active" />
                </div>

                <div className="pb-1 min-w-0">
                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white leading-tight truncate">
                    {profileUser.name || `@${profileUser.username}`}
                  </h1>
                  <p className="text-sm text-primary-300 font-medium">@{profileUser.username}</p>
                  {isOwnProfile && profileUser.email && (
                    <p className="text-xs text-white/40 truncate mt-0.5">{profileUser.email}</p>
                  )}
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {isOwnProfile ? (
                  <button
                    onClick={openEditModal}
                    className="btn-primary !py-2.5 !px-5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <FiEdit3 size={14} />
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {relationship?.status === 'accepted' && (
                      <>
                        <button
                          onClick={() => navigate(`/messages?userId=${profileUser._id}`)}
                          className="btn-primary !py-2.5 !px-4 text-xs font-bold flex items-center gap-2 cursor-pointer"
                        >
                          <FiMessageSquare size={14} />
                          Message in DM
                        </button>
                        <button
                          onClick={handleRemoveConnection}
                          className="py-2.5 px-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <FiTrash2 size={13} />
                          Remove Friend
                        </button>
                      </>
                    )}
                    {relationship?.status === 'none' && (
                      <button
                        onClick={handleSendChatRequest}
                        className="btn-primary !py-2.5 !px-4 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <FiUsers size={14} />
                        Add Friend (Send Chat Request)
                      </button>
                    )}
                    {relationship?.status === 'pending_sent' && (
                      <span className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-300 text-xs font-semibold">
                        Chat Request Sent
                      </span>
                    )}
                    {relationship?.status === 'pending_received' && (
                      <button
                        onClick={handleAcceptChatRequest}
                        className="btn-primary !py-2.5 !px-4 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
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
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/85">
                  <FiMapPin size={13} className="text-primary-400" />
                  <span>{profileUser.location}</span>
                  {isOwnProfile && (
                    <span
                      className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        profileUser.isLocationPublic !== false
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                      title={profileUser.isLocationPublic !== false ? 'Visible on your public profile' : 'Hidden from other users'}
                    >
                      {profileUser.isLocationPublic !== false ? (
                        <><FiEye size={10} /> Public</>
                      ) : (
                        <><FiEyeOff size={10} /> Private</>
                      )}
                    </span>
                  )}
                </div>
              ) : isOwnProfile ? (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-dashed border-white/15 text-xs text-white/45 hover:text-white/80 transition-colors cursor-pointer"
                >
                  <FiMapPin size={12} /> + Add location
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${platform.color}`}
                  >
                    <Icon size={13} />
                    <span>{platform.label}</span>
                    <FiExternalLink size={10} className="opacity-70" />
                  </a>
                );
              })}

              {isOwnProfile && activeSocials.length === 0 && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-dashed border-white/15 text-xs text-white/45 hover:text-white/80 transition-colors cursor-pointer"
                >
                  <FiGlobe size={12} /> + Add social links
                </button>
              )}
            </div>

            {/* About Me Bio */}
            {profileUser.bio && (
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 mb-5">
                <p className="text-[10px] font-semibold text-white/40 mb-1 uppercase tracking-wider">About Me</p>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{profileUser.bio}</p>
              </div>
            )}

            {/* 3-Column Stats Bar */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setShowFriendsModal(true)}
                className="p-3.5 sm:p-4 rounded-2xl bg-white/5 hover:bg-primary-500/10 border border-white/10 hover:border-primary-500/30 transition-all text-center cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-primary-500/15 flex items-center justify-center mx-auto mb-1.5">
                  <FiUsers className="text-primary-400 group-hover:scale-110 transition-transform" size={16} />
                </div>
                <p className="text-white font-display font-bold text-base sm:text-lg">{friendsCount}</p>
                <p className="text-white/45 text-[11px]">Friends</p>
              </button>

              <Link
                to={isOwnProfile ? '/saved-places' : '#'}
                onClick={(e) => { if (!isOwnProfile) e.preventDefault(); }}
                className="p-3.5 sm:p-4 rounded-2xl bg-white/5 hover:bg-accent-500/10 border border-white/10 hover:border-accent-500/30 transition-all text-center"
              >
                <div className="w-8 h-8 rounded-lg bg-accent-500/15 flex items-center justify-center mx-auto mb-1.5">
                  <FiMapPin className="text-accent-400" size={16} />
                </div>
                <p className="text-white font-display font-bold text-base sm:text-lg">{savedPlacesCount}</p>
                <p className="text-white/45 text-[11px]">Saved Places</p>
              </Link>

              <div className="p-3.5 sm:p-4 rounded-2xl bg-white/5 border border-white/10 text-center">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 flex items-center justify-center mx-auto mb-1.5">
                  <FiCalendar className="text-cyan-400" size={16} />
                </div>
                <p className="text-white font-display font-bold text-xs sm:text-sm truncate mt-1">{memberSince}</p>
                <p className="text-white/45 text-[11px] mt-0.5">Member Since</p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── MAIN BODY GRID ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT SIDEBAR: Friends List & Account Actions */}
          <div className="lg:col-span-4 space-y-6">

            {/* Friends Card */}
            <div className="glass-card p-5 animate-slide-up">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-sm text-white flex items-center gap-2">
                  <FiUsers className="text-primary-400" size={16} />
                  Friends
                  <span className="px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-300 text-[11px] font-bold">
                    {friendsCount}
                  </span>
                </h2>
                {friends.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowFriendsModal(true)}
                    className="text-xs text-primary-300 hover:underline font-semibold cursor-pointer"
                  >
                    View all
                  </button>
                )}
              </div>

              {friends.length === 0 ? (
                <div className="text-center py-6 px-3 rounded-xl bg-white/5 border border-white/5">
                  <p className="text-white/45 text-xs mb-3">
                    {isOwnProfile ? 'No friends yet — accept or send chat requests to connect!' : 'No friends added yet'}
                  </p>
                  {isOwnProfile && (
                    <Link
                      to="/chats"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-500/20 border border-primary-500/30 text-primary-300 text-xs font-semibold hover:bg-primary-500/30 transition-colors"
                    >
                      <FiMessageSquare size={12} /> Find Friends in Chats
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.slice(0, 5).map((friend) => (
                    <Link
                      key={friend._id}
                      to={`/profile/${friend._id}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-primary-500/25 transition-all group"
                    >
                      <div className="w-9 h-9 rounded-full bg-dark-800 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {friend.avatar ? (
                          <img
                            src={friend.avatar}
                            alt={friend.username}
                            className="w-full h-full object-cover"
                            onError={(e) => handleAvatarError(e, friend.username)}
                          />
                        ) : (
                          <FiUser size={15} className="text-white/40" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate group-hover:text-primary-300 transition-colors">
                          {friend.name || friend.username}
                        </p>
                        <p className="text-[11px] text-white/45 truncate">@{friend.username}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Account Actions (Only for own profile) */}
            {isOwnProfile && (
              <div className="glass-card p-5 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                <h2 className="font-display font-semibold text-sm text-white mb-4 flex items-center gap-2">
                  <FiLock className="text-primary-400" size={16} />
                  Account Actions
                </h2>
                <div className="space-y-3">
                  <button
                    onClick={handleLogout}
                    className="w-full py-2.5 px-4 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10 text-white/60 hover:text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FiLogOut size={14} />
                    Log out
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl border border-red-500/10 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FiTrash2 size={14} />
                    Delete Account
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: Trip Memories Diary */}
          <div className="lg:col-span-8">
            <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '0.15s' }}>
              <h2 className="font-display font-semibold text-lg text-white mb-6 flex items-center gap-2">
                <FiCamera className="text-primary-400" size={18} />
                Trip Memories Diary
              </h2>

              {/* Photo Uploader Form (Only for own profile) */}
              {isOwnProfile && (
                <form onSubmit={handleUploadMemory} className="p-4 rounded-xl border border-white/5 bg-white/3 mb-8 space-y-4">
                  <p className="text-white/60 text-xs font-bold uppercase tracking-wider mb-2">Share a new memory</p>

                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <label className="w-full sm:w-48 h-32 rounded-xl border border-dashed border-white/15 hover:border-primary-500/40 bg-white/5 hover:bg-white/8 transition-all flex flex-col items-center justify-center cursor-pointer relative overflow-hidden group">
                      {previewUrl ? (
                        <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <FiImage size={24} className="text-white/30 group-hover:text-primary-400 transition-colors mb-2" />
                          <span className="text-[10px] text-white/35 font-medium">Select photo</span>
                        </>
                      )}
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>

                    <div className="flex-1 w-full space-y-3">
                      <input
                        type="text"
                        placeholder="Add a caption about your trip..."
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-xs placeholder-white/20 focus:outline-none focus:border-primary-500/40 transition-all"
                      />

                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <select
                            value={visibility}
                            onChange={(e) => setVisibility(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-primary-500/40 transition-all appearance-none cursor-pointer"
                          >
                            <option value="public" className="bg-dark-900 text-white">🌍 Public (Everyone)</option>
                            <option value="connections" className="bg-dark-900 text-white">👥 Connections Only</option>
                            <option value="private" className="bg-dark-900 text-white">🔒 Private (Only Me)</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          disabled={uploading || !newPhoto}
                          className="btn-primary text-xs !px-4 !py-2 flex-shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                    <div key={i} className="h-48 skeleton rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : memories.length === 0 ? (
                <div className="text-center py-12">
                  <FiImage className="text-white/15 mx-auto mb-3" size={36} />
                  <p className="text-white/30 text-sm">No memories shared yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {memories.map((memory) => (
                    <div key={memory._id} className="p-3 rounded-2xl border border-white/5 bg-white/3 group relative flex flex-col justify-between overflow-hidden">
                      <div className="relative aspect-video rounded-xl overflow-hidden mb-3 bg-dark-950">
                        <img src={memory.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />

                        <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-dark-900/80 backdrop-blur-md border border-white/10 text-[9px] text-white/80 font-bold font-display uppercase tracking-widest">
                          {memory.visibility === 'public' && (
                            <><FiGlobe size={10} className="text-neon-teal" /> Public</>
                          )}
                          {memory.visibility === 'connections' && (
                            <><FiUsers size={10} className="text-primary-400" /> Connections</>
                          )}
                          {memory.visibility === 'private' && (
                            <><FiLock size={10} className="text-neon-yellow" /> Private</>
                          )}
                        </div>

                        {isOwnProfile && (
                          <button
                            onClick={() => handleDeleteMemory(memory._id)}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-500/85 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                            title="Delete Memory"
                          >
                            <FiTrash2 size={12} />
                          </button>
                        )}
                      </div>

                      <div className="px-1 flex-1 flex flex-col justify-between">
                        <p className="text-white/80 text-xs leading-relaxed font-medium line-clamp-2">
                          {memory.caption || <span className="text-white/20 italic font-normal">No caption</span>}
                        </p>
                        <p className="text-[10px] text-white/25 mt-3 font-mono">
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

      {/* Friends Modal (All accepted connections with Name + @username) */}
      {showFriendsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-md p-6 border border-white/10 bg-dark-900 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
              <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <FiUsers className="text-primary-400" />
                Friends ({friendsCount})
              </h3>
              <button
                type="button"
                onClick={() => { setShowFriendsModal(false); setFriendSearch(''); }}
                className="text-white/40 hover:text-white p-1 cursor-pointer"
              >
                <FiX size={20} />
              </button>
            </div>

            {friends.length > 0 && (
              <div className="relative mb-3">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={14} />
                <input
                  type="text"
                  placeholder="Search friends by name or @username..."
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  className="input-field !pl-9 !py-2 text-xs"
                />
              </div>
            )}

            <div className="max-h-80 overflow-y-auto space-y-2">
              {filteredFriends.length === 0 ? (
                <p className="text-center text-white/40 text-xs py-8">
                  {friends.length === 0 ? 'No friends yet' : 'No matching friends found'}
                </p>
              ) : (
                filteredFriends.map((friend) => (
                  <Link
                    key={friend._id}
                    to={`/profile/${friend._id}`}
                    onClick={() => { setShowFriendsModal(false); setFriendSearch(''); }}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-dark-800 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {friend.avatar ? (
                          <img
                            src={friend.avatar}
                            alt={friend.username}
                            className="w-full h-full object-cover"
                            onError={(e) => handleAvatarError(e, friend.username)}
                          />
                        ) : (
                          <FiUser size={16} className="text-white/40" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {friend.name || friend.username}
                        </p>
                        <p className="text-xs text-primary-300 truncate">@{friend.username}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-white/40">View &rarr;</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation & OTP Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-sm animate-fade-in animate-duration-200">
          <div className="glass-card border-red-500/20 shadow-glow-red/5 p-6 max-w-md w-full animate-scale-up animate-duration-200 relative">
            <button
              onClick={resetDeleteModal}
              disabled={deleting || sendingDeleteOtp}
              className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors cursor-pointer p-1 disabled:opacity-40"
            >
              <FiX size={18} />
            </button>

            <h3 className="font-display font-bold text-white text-lg mb-2 flex items-center gap-2">
              <span className="text-red-500">⚠️</span> Permanent Account Deletion
            </h3>

            {deleteStep === 'confirm' ? (
              <>
                <p className="text-white/60 text-sm mb-6 leading-relaxed">
                  Are you absolutely sure you want to delete your account? This action is <strong>irreversible</strong> and will permanently delete all your user profile data, saved places, direct messages, chat connections, rooms, outing plans, memories, and notifications.
                </p>
                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={resetDeleteModal}
                    disabled={sendingDeleteOtp}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/80 rounded-xl text-sm transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestDeleteOtp}
                    disabled={sendingDeleteOtp}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {sendingDeleteOtp ? 'Sending OTP...' : 'Continue & Send OTP'}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-5">
                <p className="text-white/60 text-xs leading-relaxed">
                  Enter the 6-digit verification code sent to{' '}
                  <span className="text-red-300 font-semibold">{profileUser?.email}</span>{' '}
                  to permanently delete your account.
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
                      className={`w-10 h-12 rounded-xl text-center text-lg font-display font-bold
                        bg-dark-800 border-2 text-white outline-none transition-all duration-200
                        ${digit ? 'border-red-500 text-red-300' : 'border-white/10 focus:border-red-500/50'}`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleRequestDeleteOtp}
                    disabled={sendingDeleteOtp || deleting}
                    className="text-xs text-white/45 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {sendingDeleteOtp ? 'Resending...' : 'Resend code'}
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={resetDeleteModal}
                      disabled={deleting}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/80 rounded-xl text-sm transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleting || deleteOtp.join('').length < 6}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-lg p-6 animate-scale-in relative border border-white/10 shadow-2xl bg-dark-900 text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6">
              <h3 className="font-display font-bold text-lg text-white">Edit Profile</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-white/40 hover:text-white transition-colors cursor-pointer p-1"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Photo Selector */}
              <div className="flex flex-col items-center gap-3">
                <div
                  className="relative group cursor-pointer"
                  onClick={() => document.getElementById('avatar-upload-input').click()}
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 p-0.5">
                    <div className="w-full h-full rounded-full bg-dark-800 flex items-center justify-center overflow-hidden">
                      {editPhotoPreview ? (
                        <img
                          src={editPhotoPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => handleAvatarError(e, editForm.username)}
                        />
                      ) : (
                        <FiUser size={32} className="text-white/40" />
                      )}
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <FiCamera size={18} className="text-white" />
                  </div>
                </div>
                <span className="text-[10px] text-white/40">Click photo to upload new image</span>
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
                  <label className="block text-xs font-semibold text-white/50 mb-2 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your name"
                    className="input-field !py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/50 mb-2 uppercase tracking-wider">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    disabled={lockStatus.locked}
                    value={editForm.username}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, username: e.target.value.replace(/[^a-zA-Z0-9._]/g, '') }))}
                    placeholder="username"
                    className={`input-field !py-2.5 text-sm ${lockStatus.locked ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                </div>
              </div>
              {lockStatus.locked ? (
                <p className="text-[10px] text-yellow-400 -mt-3 leading-relaxed">
                  ⚠️ Username locked. You can change it again in {lockStatus.daysLeft} days (on {lockStatus.nextDate}).
                </p>
              ) : (
                <p className="text-[9px] text-white/30 -mt-3 leading-relaxed">
                  Username can only be changed once a month (letters, numbers, periods, underscores).
                </p>
              )}

              {/* Location & Public/Private Toggle */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider">
                    Location
                  </label>
                  <div className="inline-flex rounded-lg bg-white/5 border border-white/10 p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, isLocationPublic: true }))}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                        editForm.isLocationPublic
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-white/45 hover:text-white'
                      }`}
                    >
                      <FiEye size={11} /> Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, isLocationPublic: false }))}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                        !editForm.isLocationPublic
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-white/45 hover:text-white'
                      }`}
                    >
                      <FiEyeOff size={11} /> Private
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <FiMapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" size={15} />
                  <input
                    type="text"
                    maxLength={100}
                    value={editForm.location}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Mumbai, Maharashtra"
                    className="input-field !pl-10 !py-2.5 text-sm"
                  />
                </div>
                <p className="text-[10px] text-white/35 mt-1">
                  {editForm.isLocationPublic
                    ? 'Your location will be visible on your profile.'
                    : 'Private: only you can see your location.'}
                </p>
              </div>

              {/* Social Links */}
              <div>
                <label className="block text-xs font-semibold text-white/50 mb-2 uppercase tracking-wider">
                  Social Links
                </label>
                <div className="space-y-2.5">
                  {SOCIAL_PLATFORMS.map((platform) => {
                    const Icon = platform.icon;
                    return (
                      <div key={platform.key} className="relative flex items-center">
                        <div className="absolute left-3 text-white/45 flex items-center gap-1.5 pointer-events-none">
                          <Icon size={14} />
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
                          className="input-field !pl-10 !py-2 text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* About Me */}
              <div>
                <label className="block text-xs font-semibold text-white/50 mb-2 uppercase tracking-wider flex justify-between">
                  <span>About Me</span>
                  <span className={`${editForm.bio.length > 300 ? 'text-red-400 font-bold' : 'text-white/30'}`}>
                    {editForm.bio.length} / 300 characters
                  </span>
                </label>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bio: e.target.value }))}
                  placeholder="Tell others about yourself, your favorite travel styles, vibes, etc..."
                  rows={3}
                  maxLength={300}
                  className="input-field py-2 resize-none text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-white/5 mt-6">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-white/70 hover:text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="flex-1 btn-primary py-2.5 flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  {savingProfile ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
