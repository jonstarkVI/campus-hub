import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarBlank,
  Camera,
  Check,
  Checks,
  Copy,
  DotsThreeVertical,
  DownloadSimple,
  Eye,
  FileText,
  Flag,
  Image as ImageIcon,
  Info,
  Link as LinkIcon,
  LockKey,
  MagnifyingGlass,
  MapPin,
  Microphone,
  Paperclip,
  PaperPlaneRight,
  PencilSimple,
  Phone,
  Play,
  Plus,
  Prohibit,
  PushPin,
  ShareFat,
  Smiley,
  SpeakerHigh,
  Star,
  Stop,
  Trash,
  UserCircle,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type {
  DirectMessageThread,
  DisappearingTimer,
  Group,
  Message,
  QuotedRef,
  RoomPreferences,
  User,
} from '../types/campus';
import {
  downloadVcfCard,
  exportChatAsTxt,
  extractUrls,
  renderFormattedChatText,
} from '../utils/chatFormat';
import { getDeterministicAvatarClass, getInitials } from '../utils/avatar';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const STICKERS = ['🔥', '🚀', '💯', '🎉', '🙌', '😎', '🤝', '✨'];
const SENDER_COLORS = [
  'text-[#53bdeb]',
  'text-[#00a884]',
  'text-amber-400',
  'text-pink-400',
  'text-violet-400',
  'text-orange-400',
];

function getSenderColor(senderId: string): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i++) {
    hash = (hash * 31 + senderId.charCodeAt(i)) | 0;
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}

const WALLPAPERS = [
  { id: 'obsidian', label: 'Doodle Dark', className: 'wa-doodle-bg' },
  { id: 'midnight', label: 'Midnight', className: 'bg-gradient-to-b from-[#0C1220] to-[#0b141a]' },
  { id: 'forest', label: 'Deep Teal', className: 'bg-gradient-to-b from-[#0A1E1A] to-[#0b141a]' },
  { id: 'plum', label: 'Plum', className: 'bg-gradient-to-b from-[#170E1F] to-[#0b141a]' },
];

interface ChatRoomViewProps {
  roomId: string;
  title: string;
  subtitle?: string;
  isGroup: boolean;
  group?: Group;
  dmThread?: DirectMessageThread;
  currentUser: User;
  allUsers: User[];
  allGroups: Group[];
  allDms: DirectMessageThread[];
  messages: Message[];
  roomPrefs: RoomPreferences;
  blockedUserIds: string[];
  readReceipts: boolean;
  initialQuoted?: QuotedRef | null;
  onClearInitialQuoted?: () => void;
  onBack: () => void;
  onSendMessage: (
    payload: Omit<Message, 'id' | 'roomId' | 'senderId' | 'senderName' | 'createdAt'>
  ) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onToggleStar: (messageId: string) => void;
  onPinMessage: (messageId: string, durationHours: 24 | 168 | 720 | null) => void;
  onEditMessage: (messageId: string, newText: string) => void;
  onDeleteMessage: (messageId: string, mode: 'for_me' | 'for_everyone') => void;
  onMarkViewOnce: (messageId: string) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onRsvpEvent: (messageId: string, choice: 'going' | 'maybe' | 'cant_go') => void;
  onFlagMessage: (messageId: string, reason: string) => void;
  onForwardMessage: (targetRoomId: string, message: Message) => void;
  onReplyPrivately: (senderId: string, quoted: QuotedRef) => void;
  onOpenDmWithUser: (otherUserId: string) => void;
  onJumpToGroup?: (groupId: string) => void;
  onToggleBlockUser: (otherUserId: string) => void;
  onUpdateRoomPrefs: (patch: Partial<RoomPreferences>) => void;
  onClearRoom: () => void;
  onEditGroup?: () => void;
  showToast: (msg: string) => void;
}

export function ChatRoomView({
  roomId,
  title,
  subtitle,
  isGroup,
  group,
  dmThread,
  currentUser,
  allUsers,
  allGroups,
  allDms,
  messages,
  roomPrefs,
  blockedUserIds,
  readReceipts,
  initialQuoted,
  onClearInitialQuoted,
  onBack,
  onSendMessage,
  onToggleReaction,
  onToggleStar,
  onPinMessage,
  onEditMessage,
  onDeleteMessage,
  onMarkViewOnce,
  onVotePoll,
  onRsvpEvent,
  onFlagMessage,
  onForwardMessage,
  onReplyPrivately,
  onOpenDmWithUser,
  onJumpToGroup,
  onToggleBlockUser,
  onUpdateRoomPrefs,
  onClearRoom,
  onEditGroup,
  showToast,
}: ChatRoomViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number; msgId: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  // Composer & Drafts
  const [draft, setDraft] = useState(roomPrefs.draft ?? '');
  const [replyTo, setReplyTo] = useState<QuotedRef | null>(initialQuoted ?? null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [viewOnceNext, setViewOnceNext] = useState(false);
  const [hdNext, setHdNext] = useState(true);

  // Menus & Drawers
  const [attachOpen, setAttachOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<'media' | 'docs' | 'links' | 'polls' | 'starred' | 'members'>('media');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIdx, setSearchIdx] = useState(0);

  // Message actions / modals
  const [selectedMsg, setSelectedMsg] = useState<Message | null>(null);
  const [forwardMsg, setForwardMsg] = useState<Message | null>(null);
  const [msgInfoModal, setMsgInfoModal] = useState<Message | null>(null);
  const [senderProfile, setSenderProfile] = useState<User | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [multiSelectIds, setMultiSelectIds] = useState<string[]>([]);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Poll / Event creators
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpts, setPollOpts] = useState(['', '']);
  const [pollMulti, setPollMulti] = useState(false);
  const [pollAnon, setPollAnon] = useState(false);

  const [eventOpen, setEventOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventStarts, setEventStarts] = useState('');
  const [eventVenue, setEventVenue] = useState('');

  // Voice recording
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceSec, setVoiceSec] = useState(0);
  const [voiceSpeed, setVoiceSpeed] = useState<Record<string, number>>({});
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  // Simulated Call
  const [callMode, setCallMode] = useState<'audio' | 'video' | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callMuted, setCallMuted] = useState(false);

  // Chat lock PIN gate
  const lockPin = roomPrefs.lockPin ?? dmThread?.lockPin ?? null;
  const [unlocked, setUnlocked] = useState(!lockPin);
  const [pinAttempt, setPinAttempt] = useState('');

  useEffect(() => {
    setDraft(roomPrefs.draft ?? '');
    setUnlocked(!lockPin);
    setPinAttempt('');
  }, [roomId, lockPin]);

  useEffect(() => {
    if (initialQuoted) {
      setReplyTo(initialQuoted);
      onClearInitialQuoted?.();
    }
  }, [initialQuoted]);

  // Save draft per room
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (draft !== (roomPrefs.draft ?? '')) {
        onUpdateRoomPrefs({ draft });
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [draft, roomPrefs.draft]);

  // Call timer
  useEffect(() => {
    if (!callMode) {
      setCallSeconds(0);
      return;
    }
    const i = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(i);
  }, [callMode]);

  // Voice timer
  useEffect(() => {
    if (!recordingVoice) {
      setVoiceSec(0);
      return;
    }
    const i = window.setInterval(() => setVoiceSec((s) => s + 1), 1000);
    return () => window.clearInterval(i);
  }, [recordingVoice]);

  const visibleMessages = useMemo(
    () => messages.filter((m) => !(m.deletedFor ?? []).includes(currentUser.id)),
    [messages, currentUser.id]
  );

  const pinnedMsg = useMemo(
    () =>
      [...visibleMessages]
        .reverse()
        .find((m) => m.pinned && (!m.pinExpiresAt || new Date(m.pinExpiresAt).getTime() > Date.now())),
    [visibleMessages]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleMessages.filter((m) => m.text.toLowerCase().includes(q));
  }, [visibleMessages, searchQuery]);

  const activeWallpaperClass =
    WALLPAPERS.find((w) => w.id === (roomPrefs.wallpaper ?? 'obsidian'))?.className ??
    'wa-doodle-bg';

  function scrollToBottom() {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }

  useEffect(() => {
    scrollToBottom();
  }, [roomId, visibleMessages.length]);

  function jumpToMessage(messageId: string) {
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(messageId);
    window.setTimeout(() => setHighlightedId((h) => (h === messageId ? null : h)), 1600);
  }

  function handleSend() {
    const text = draft.trim();
    if (!text) return;

    if (editingMsgId) {
      onEditMessage(editingMsgId, text);
      setEditingMsgId(null);
      setDraft('');
      return;
    }

    onSendMessage({
      text,
      quoted: replyTo ?? undefined,
      replyToId: replyTo?.messageId,
    });
    setDraft('');
    setReplyTo(null);
    onUpdateRoomPrefs({ draft: '' });
  }

  function handlePickImageOrVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    reader.onload = () => {
      onSendMessage({
        text: file.name,
        viewOnce: viewOnceNext,
        attachment: {
          type: isVideo ? 'video' : 'image',
          url: String(reader.result),
          name: file.name,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          hd: hdNext,
        },
      });
      setViewOnceNext(false);
      setAttachOpen(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handlePickDocument(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onSendMessage({
      text: file.name,
      attachment: {
        type: 'document',
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      },
    });
    setAttachOpen(false);
    e.target.value = '';
  }

  async function toggleVoiceRecord() {
    if (recordingVoice) {
      mediaRecRef.current?.stop();
      setRecordingVoice(false);
      onSendMessage({
        text: '',
        attachment: {
          type: 'voice',
          durationSec: Math.max(1, voiceSec),
          name: 'Voice Note',
        },
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      rec.onstop = () => stream.getTracks().forEach((t) => t.stop());
      rec.start();
      mediaRecRef.current = rec;
    } catch {
      // Simulated fallback when mic unavailable
    }
    setRecordingVoice(true);
  }

  function handleCreatePoll() {
    const q = pollQuestion.trim();
    const opts = pollOpts.map((o) => o.trim()).filter(Boolean);
    if (!q || opts.length < 2) return;
    onSendMessage({
      text: '',
      attachment: {
        type: 'poll',
        question: q,
        multiChoice: pollMulti,
        anonymous: pollAnon,
        options: opts.map((t, i) => ({ id: `opt_${Date.now()}_${i}`, text: t, voterIds: [] })),
      },
    });
    setPollQuestion('');
    setPollOpts(['', '']);
    setPollOpen(false);
    setAttachOpen(false);
  }

  function handleCreateEvent() {
    if (!eventTitle.trim()) return;
    onSendMessage({
      text: '',
      attachment: {
        type: 'event',
        title: eventTitle.trim(),
        startsAt: eventStarts || 'TBA',
        venue: eventVenue.trim() || 'Campus',
        rsvps: {},
      },
    });
    setEventTitle('');
    setEventStarts('');
    setEventVenue('');
    setEventOpen(false);
    setAttachOpen(false);
  }

  function formatDuration(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // PIN Lock Gate
  if (lockPin && !unlocked) {
    return (
      <div className="h-[calc(100dvh-5rem)] bento-card rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
          <LockKey size={24} weight="fill" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">Chat Locked</h2>
          <p className="text-xs text-zinc-400">Enter 4-digit PIN to open {title}</p>
        </div>
        <input
          type="password"
          maxLength={4}
          value={pinAttempt}
          onChange={(e) => setPinAttempt(e.target.value)}
          placeholder="••••"
          className="w-32 min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.1] text-center tracking-[0.5em] text-white font-bold"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-4 rounded-xl bg-white/[0.04] text-xs text-zinc-300 cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              if (pinAttempt === lockPin) setUnlocked(true);
              else showToast('Incorrect PIN');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Unlock
          </button>
        </div>
      </div>
    );
  }

  const canSend = !group?.settings?.adminsOnly || currentUser.role === 'admin';
  const showMentionHint = draft.endsWith('@');
  const mentionCandidates = isGroup
    ? [
        ...(currentUser.role === 'admin'
          ? [{ id: 'all', name: 'all', label: 'all (Notify everyone)' }]
          : []),
        ...allUsers.map((u) => ({ id: u.id, name: u.name.replace(/\s+/g, ''), label: u.name })),
      ]
    : [];

  return (
    <div
      className={`relative flex flex-col h-full w-full overflow-hidden ${activeWallpaperClass}`}
    >
      {/* Header */}
      <header className="px-3 h-[60px] bg-[#0B141A] md:bg-[#202C33] border-b border-[#222D34] flex items-center justify-between gap-2 shrink-0 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden p-2 rounded-full hover:bg-[#2A3942] text-[#E9EDEF] shrink-0 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <div
              className={`h-10 w-10 rounded-full border font-semibold text-sm flex items-center justify-center shrink-0 ${getDeterministicAvatarClass(roomId + title)}`}
            >
              {getInitials(title)}
            </div>
            <div className="min-w-0">
              <div className="text-[15.5px] font-semibold text-[#E9EDEF] truncate flex items-center gap-1.5">
                {title}
                {currentUser.role === 'admin' && isGroup && group?.visibility.mode !== 'universal' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#103529] text-[#21C063] uppercase shrink-0">
                    Admin View
                  </span>
                )}
              </div>
              <div className="text-[12px] text-[#8696A0] truncate">
                {subtitle ?? (isGroup ? 'tap for info' : 'online')}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setCallMode('video')}
            className="p-2 rounded-full hover:bg-[#2a3942] text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
            title="Video Call"
          >
            <VideoCamera size={19} />
          </button>
          <button
            type="button"
            onClick={() => setCallMode('audio')}
            className="p-2 rounded-full hover:bg-[#2a3942] text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
            title="Audio Call"
          >
            <Phone size={18} />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-2 rounded-full hover:bg-[#2a3942] text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
            title="Search in chat"
          >
            <MagnifyingGlass size={18} />
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="p-2 rounded-full hover:bg-[#2a3942] text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
            title="Room Info & Menu"
          >
            <DotsThreeVertical size={19} weight="bold" />
          </button>
        </div>
      </header>

      {/* In-Chat Search Bar */}
      {searchOpen && (
        <div className="px-3 py-2 bg-[#12141B] border-b border-white/[0.08] flex items-center gap-2 text-xs">
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchIdx(0);
            }}
            placeholder="Search messages..."
            className="flex-1 bg-transparent text-white focus:outline-none"
          />
          {searchMatches.length > 0 && (
            <span className="text-[10px] text-zinc-400 tabular-nums">
              {searchIdx + 1}/{searchMatches.length}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              if (searchMatches.length === 0) return;
              const next = (searchIdx - 1 + searchMatches.length) % searchMatches.length;
              setSearchIdx(next);
              jumpToMessage(searchMatches[next].id);
            }}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (searchMatches.length === 0) return;
              const next = (searchIdx + 1) % searchMatches.length;
              setSearchIdx(next);
              jumpToMessage(searchMatches[next].id);
            }}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowDown size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
            }}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Pinned Banner */}
      {pinnedMsg && (
        <button
          type="button"
          onClick={() => jumpToMessage(pinnedMsg.id)}
          className="px-3.5 py-2 bg-[#12141B]/95 border-b border-emerald-500/20 flex items-center gap-2 text-left text-xs cursor-pointer"
        >
          <PushPin size={14} weight="fill" className="text-emerald-400 shrink-0" />
          <span className="truncate text-zinc-200 flex-1">
            {pinnedMsg.text || `[${pinnedMsg.attachment?.type ?? 'Pinned'}]`}
          </span>
        </button>
      )}

      {/* Multi-select Bulk Bar */}
      {multiSelectIds.length > 0 && (
        <div className="px-3.5 py-2 bg-emerald-500/15 border-b border-emerald-500/30 flex items-center justify-between text-xs">
          <span className="font-semibold text-emerald-200 tabular-nums">
            {multiSelectIds.length} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const txt = visibleMessages
                  .filter((m) => multiSelectIds.includes(m.id))
                  .map((m) => `${m.senderName}: ${m.text}`)
                  .join('\n');
                navigator.clipboard?.writeText(txt);
                showToast('Copied selected messages');
                setMultiSelectIds([]);
              }}
              className="px-2 py-1 rounded bg-white/[0.1] text-white cursor-pointer"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={() => {
                for (const id of multiSelectIds) onDeleteMessage(id, 'for_me');
                setMultiSelectIds([]);
              }}
              className="px-2 py-1 rounded bg-rose-500/20 text-rose-200 cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setMultiSelectIds([])}
              className="text-zinc-300 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Message Stream */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setShowScrollBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 140);
        }}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-2"
      >
        {visibleMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-zinc-500 italic">
            No messages yet. Say hello!
          </div>
        ) : (
          visibleMessages.map((m, idx) => {
            const mine = m.senderId === currentUser.id;
            const prev = visibleMessages[idx - 1];
            const dateStr = new Date(m.createdAt).toDateString();
            const showDate = !prev || new Date(prev.createdAt).toDateString() !== dateStr;
            const isFirstInRun = showDate || prev.senderId !== m.senderId;
            const senderUser = allUsers.find((u) => u.id === m.senderId);
            const isStarred = (m.starredBy ?? []).includes(currentUser.id);
            const isViewedOnce = m.viewOnce && (m.viewedBy ?? []).includes(currentUser.id);
            const speed = voiceSpeed[m.id] ?? 1;
            const isSelected = multiSelectIds.includes(m.id);

            return (
              <div key={m.id}>
                {showDate && (
                  <div className="my-2.5 flex justify-center">
                    <span className="px-3 py-1 rounded-lg bg-[#182229] text-[11px] font-medium text-[#8696a0] shadow-sm">
                      {dateStr === new Date().toDateString() ? 'Today' : dateStr}
                    </span>
                  </div>
                )}

                <div
                  id={`msg-${m.id}`}
                  onTouchStart={(e) => {
                    const t = e.touches[0];
                    swipeStartRef.current = { x: t.clientX, y: t.clientY, msgId: m.id };
                  }}
                  onTouchMove={(e) => {
                    if (!swipeStartRef.current) return;
                    const t = e.touches[0];
                    const dx = t.clientX - swipeStartRef.current.x;
                    const dy = Math.abs(t.clientY - swipeStartRef.current.y);
                    if (dy > 16) {
                      swipeStartRef.current = null;
                    } else if (dx > 58) {
                      setReplyTo({
                        messageId: m.id,
                        senderName: m.senderName,
                        snippet: m.text || `[${m.attachment?.type ?? 'message'}]`,
                        fromGroupId: isGroup ? roomId : undefined,
                        fromGroupName: isGroup ? title : undefined,
                      });
                      swipeStartRef.current = null;
                    }
                  }}
                  onTouchEnd={() => (swipeStartRef.current = null)}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'} ${
                    highlightedId === m.id ? 'bg-emerald-500/10 rounded-2xl p-1 -mx-1 transition' : ''
                  } ${isSelected ? 'bg-sky-500/10 rounded-xl p-1' : ''}`}
                >
                  {/* Group Sender Header */}
                  {isGroup && !mine && (
                    <button
                      type="button"
                      onClick={() => senderUser && setSenderProfile(senderUser)}
                      className={`text-[11px] font-semibold hover:underline px-2 mb-0.5 cursor-pointer ${getSenderColor(m.senderId)}`}
                    >
                      {m.senderName}
                    </button>
                  )}

                  <div
                    onClick={() => {
                      if (multiSelectIds.length > 0) {
                        setMultiSelectIds((prevIds) =>
                          prevIds.includes(m.id)
                            ? prevIds.filter((x) => x !== m.id)
                            : [...prevIds, m.id]
                        );
                      } else {
                        setSelectedMsg(m);
                      }
                    }}
                    className={`max-w-[85%] rounded-[14px] px-3 py-1.5 text-[14px] leading-snug shadow-sm cursor-pointer ${
                      mine
                        ? `bg-[#005C4B] text-[#E9EDEF] ${isFirstInRun ? 'wa-tail-out' : ''}`
                        : `bg-[#202C33] text-[#E9EDEF] ${isFirstInRun ? 'wa-tail-in' : ''}`
                    }`}
                  >
                    {m.forwarded && (
                      <div className="text-[10px] italic text-zinc-400 flex items-center gap-1">
                        <ShareFat size={10} /> Forwarded
                      </div>
                    )}

                    {/* Quoted / Reply Privately Card */}
                    {m.quoted && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (m.quoted?.fromGroupId && !isGroup && onJumpToGroup) {
                            onJumpToGroup(m.quoted.fromGroupId);
                          } else {
                            jumpToMessage(m.quoted!.messageId);
                          }
                        }}
                        className="w-full text-left rounded-lg bg-black/30 border-l-2 border-emerald-400 px-2.5 py-1.5 text-[11px] cursor-pointer"
                      >
                        <div className="font-semibold text-emerald-300 flex items-center justify-between gap-2">
                          <span>{m.quoted.senderName}</span>
                          {m.quoted.fromGroupName && (
                            <span className="text-[9px] text-zinc-400 truncate">
                              From: {m.quoted.fromGroupName}
                            </span>
                          )}
                        </div>
                        <div className="text-zinc-400 truncate">{m.quoted.snippet}</div>
                      </button>
                    )}

                    {m.deletedForEveryone ? (
                      <span className="italic text-zinc-500">This message was deleted</span>
                    ) : (
                      <>
                        {/* Attachments */}
                        {m.attachment?.type === 'image' && (
                          m.viewOnce ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isViewedOnce) return;
                                onMarkViewOnce(m.id);
                                setLightboxUrl(m.attachment!.url ?? null);
                              }}
                              className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2 text-xs text-emerald-300 cursor-pointer"
                            >
                              <Eye size={15} />
                              {isViewedOnce ? 'Opened' : 'View-Once Photo (1)'}
                            </button>
                          ) : (
                            <div className="relative">
                              <img
                                src={m.attachment.url}
                                alt={m.attachment.name}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLightboxUrl(m.attachment!.url ?? null);
                                }}
                                className="rounded-xl max-h-56 w-auto object-cover"
                              />
                              {m.attachment.hd && (
                                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white">
                                  HD
                                </span>
                              )}
                            </div>
                          )
                        )}

                        {m.attachment?.type === 'video' && (
                          <div className="rounded-xl bg-black/40 p-2 text-zinc-200 flex items-center gap-2">
                            <VideoCamera size={18} className="text-emerald-400" />
                            <span className="truncate">{m.attachment.name}</span>
                            {m.attachment.hd && <span className="text-[9px] font-bold">HD</span>}
                          </div>
                        )}

                        {m.attachment?.type === 'document' && (
                          <div className="rounded-xl bg-black/30 border border-white/[0.08] p-2.5 flex items-center gap-2.5">
                            <FileText size={22} weight="fill" className="text-blue-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold truncate">{m.attachment.name}</div>
                              <div className="text-[10px] text-zinc-400">{m.attachment.sizeLabel}</div>
                            </div>
                          </div>
                        )}

                        {m.attachment?.type === 'voice' && (
                          <div className="flex items-center gap-2 min-w-[180px] py-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                showToast('Playing voice note');
                              }}
                              className="h-8 w-8 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Play size={14} weight="fill" />
                            </button>
                            <div className="flex-1 flex items-center gap-0.5 h-6">
                              {[40, 75, 55, 90, 60, 80, 45, 70, 50, 85, 40].map((h, i) => (
                                <span
                                  key={i}
                                  style={{ height: `${h}%` }}
                                  className="w-1 rounded-full bg-emerald-400/70"
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
                                setVoiceSpeed((p) => ({ ...p, [m.id]: next }));
                              }}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/[0.08] text-emerald-300 tabular-nums cursor-pointer"
                            >
                              {speed}x
                            </button>
                          </div>
                        )}

                        {m.attachment?.type === 'video_note' && (
                          <div className="h-28 w-28 rounded-full bg-gradient-to-br from-emerald-500/30 to-teal-500/20 border-2 border-emerald-400/50 flex flex-col items-center justify-center gap-1 text-emerald-200">
                            <VideoCamera size={24} weight="fill" />
                            <span className="text-[10px] tabular-nums">
                              {formatDuration(m.attachment.durationSec ?? 5)}
                            </span>
                          </div>
                        )}

                        {m.attachment?.type === 'poll' && m.attachment.options && (
                          <div
                            className="space-y-2 min-w-[210px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="font-bold text-white">{m.attachment.question}</div>
                            {m.attachment.anonymous && (
                              <div className="text-[10px] text-zinc-400">Anonymous poll</div>
                            )}
                            {(() => {
                              const total = m.attachment!.options!.reduce(
                                (sum, o) => sum + o.voterIds.length,
                                0
                              );
                              return m.attachment!.options!.map((opt) => {
                                const voted = opt.voterIds.includes(currentUser.id);
                                const pct = total === 0 ? 0 : Math.round((opt.voterIds.length / total) * 100);
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => onVotePoll(m.id, opt.id)}
                                    className="w-full text-left rounded-lg bg-black/30 border border-white/[0.08] p-2 space-y-1 cursor-pointer"
                                  >
                                    <div className="flex justify-between text-[11px]">
                                      <span className={voted ? 'font-bold text-emerald-300' : 'text-zinc-200'}>
                                        {voted ? '✓ ' : ''}{opt.text}
                                      </span>
                                      <span className="tabular-nums text-zinc-400">
                                        {opt.voterIds.length} ({pct}%)
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                                      <div
                                        style={{ width: `${pct}%` }}
                                        className="h-full bg-emerald-500 transition-all"
                                      />
                                    </div>
                                  </button>
                                );
                              });
                            })()}
                          </div>
                        )}

                        {m.attachment?.type === 'event' && (
                          <div
                            className="space-y-2 min-w-[200px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-2 font-bold text-white">
                              <CalendarBlank size={16} weight="fill" className="text-violet-400" />
                              {m.attachment.title}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {m.attachment.startsAt} · {m.attachment.venue}
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  { k: 'going', label: 'Going' },
                                  { k: 'maybe', label: 'Maybe' },
                                  { k: 'cant_go', label: "Can't" },
                                ] as const
                              ).map(({ k, label }) => {
                                const mineChoice = m.attachment?.rsvps?.[currentUser.id] === k;
                                const count = Object.values(m.attachment?.rsvps ?? {}).filter(
                                  (v) => v === k
                                ).length;
                                return (
                                  <button
                                    key={k}
                                    type="button"
                                    onClick={() => onRsvpEvent(m.id, k)}
                                    className={`py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                                      mineChoice
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                        : 'bg-white/[0.04] border-white/[0.08] text-zinc-400'
                                    }`}
                                  >
                                    {label} ({count})
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {m.attachment?.type === 'location' && (
                          <div className="rounded-xl bg-black/30 border border-white/[0.08] p-2.5 flex items-center gap-2.5">
                            <MapPin size={22} weight="fill" className="text-rose-400 shrink-0" />
                            <div className="text-[11px]">
                              <div className="font-semibold text-white">
                                {m.attachment.label ?? 'Shared Location'}
                              </div>
                              <div className="text-zinc-400">
                                {m.attachment.isLive ? 'Live location (simulated)' : 'Pinned on campus map'}
                              </div>
                            </div>
                          </div>
                        )}

                        {m.attachment?.type === 'contact' && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadVcfCard(
                                m.attachment?.contactName ?? 'Contact',
                                m.attachment?.contactEmail ?? ''
                              );
                            }}
                            className="rounded-xl bg-black/30 border border-white/[0.08] p-2.5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <UserCircle size={24} weight="fill" className="text-teal-400 shrink-0" />
                            <div className="min-w-0 flex-1 text-[11px]">
                              <div className="font-semibold text-white truncate">
                                {m.attachment.contactName}
                              </div>
                              <div className="text-zinc-400 truncate">
                                {m.attachment.contactEmail}
                              </div>
                            </div>
                            <DownloadSimple size={15} className="text-emerald-400" />
                          </div>
                        )}

                        {(m.attachment?.type === 'sticker' || m.attachment?.type === 'gif') && (
                          <div className="text-4xl py-1">{m.attachment.name}</div>
                        )}

                        {m.text && <div className="break-words">{renderFormattedChatText(m.text)}</div>}
                      </>
                    )}

                    {/* Meta row */}
                    <div className="flex items-center justify-end gap-1 text-[10px] text-[#8696a0] tabular-nums">
                      {isStarred && <Star size={10} weight="fill" className="text-[#8696a0]" />}
                      {m.editedAt && <span>edited</span>}
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {mine &&
                        (readReceipts ? (
                          <Checks size={14} className="text-[#53bdeb]" />
                        ) : (
                          <Check size={14} className="text-[#8696a0]" />
                        ))}
                    </div>
                  </div>

                  {/* Reactions */}
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1 px-1">
                      {Object.entries(m.reactions).map(([emoji, uids]) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onToggleReaction(m.id, emoji)}
                          className={`px-1.5 py-0.5 rounded-full text-[10px] border flex items-center gap-1 cursor-pointer ${
                            uids.includes(currentUser.id)
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                              : 'bg-[#12141B] border-white/[0.1] text-zinc-300'
                          }`}
                        >
                          <span>{emoji}</span>
                          <span className="tabular-nums">{uids.length}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Scroll-to-bottom FAB */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute right-4 bottom-20 h-9 w-9 rounded-full bg-[#181B24] border border-white/[0.12] text-zinc-200 flex items-center justify-center shadow-lg cursor-pointer"
        >
          <ArrowDown size={16} />
        </button>
      )}

      {/* Reply / Edit Bar */}
      {(replyTo || editingMsgId) && (
        <div className="px-3 py-2 bg-[#12141B] border-t border-white/[0.08] flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0 border-l-2 border-emerald-500 pl-2">
            <div className="text-[10px] font-bold text-emerald-400">
              {editingMsgId
                ? 'Editing message'
                : replyTo?.fromGroupName
                  ? `Replying privately to ${replyTo.senderName} (${replyTo.fromGroupName})`
                  : `Replying to ${replyTo?.senderName}`}
            </div>
            {replyTo && <div className="text-zinc-400 truncate">{replyTo.snippet}</div>}
          </div>
          <button
            type="button"
            onClick={() => {
              setReplyTo(null);
              setEditingMsgId(null);
            }}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Mentions Autocomplete */}
      {showMentionHint && mentionCandidates.length > 0 && (
        <div className="px-3 py-2 bg-[#12141B] border-t border-white/[0.08] flex gap-1.5 overflow-x-auto">
          {mentionCandidates.slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setDraft((d) => `${d}${c.name} `)}
              className="px-2.5 py-1 rounded-full bg-white/[0.06] text-[11px] text-emerald-300 shrink-0 cursor-pointer"
            >
              @{c.label}
            </button>
          ))}
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handlePickImageOrVideo}
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt"
        className="hidden"
        onChange={handlePickDocument}
      />

      {/* Floating Pill Composer (Mobile) / Bar Composer (Desktop) */}
      {canSend ? (
        <div className="px-2 py-2 bg-transparent md:bg-[#202C33] md:border-t md:border-[#222D34] flex items-end gap-2 shrink-0">
          {/* Pill container */}
          <div className="flex-1 min-w-0 min-h-[48px] rounded-full md:rounded-lg bg-[#202C33] md:bg-[#2A3942] px-1.5 md:px-2 flex items-center gap-0.5 shadow-md md:shadow-none">
            <button
              type="button"
              onClick={() => {
                setEmojiOpen((v) => !v);
                setAttachOpen(false);
              }}
              className="p-2 rounded-full text-[#8696A0] hover:text-[#E9EDEF] cursor-pointer shrink-0"
              title="Emoji & Stickers"
            >
              <Smiley size={22} />
            </button>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                recordingVoice
                  ? `Recording... ${formatDuration(voiceSec)}`
                  : 'Message'
              }
              className="flex-1 min-w-0 min-h-[42px] bg-transparent px-1.5 text-[16px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setAttachOpen((v) => !v);
                setEmojiOpen(false);
              }}
              className="p-2 rounded-full text-[#8696A0] hover:text-[#E9EDEF] cursor-pointer shrink-0"
              title="Attach"
            >
              <Paperclip size={21} />
            </button>
            {!draft.trim() && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-full text-[#8696A0] hover:text-[#E9EDEF] cursor-pointer shrink-0"
                title="Camera / Photo"
              >
                <Camera size={21} />
              </button>
            )}
          </div>

          {/* Detached circular #21C063 Mic / Send button */}
          {draft.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              aria-label="Send message"
              className="h-12 w-12 rounded-full bg-[#21C063] hover:bg-[#25D366] active:scale-95 text-[#0B141A] flex items-center justify-center shrink-0 shadow-md transition cursor-pointer"
            >
              <PaperPlaneRight size={20} weight="fill" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleVoiceRecord}
              aria-label="Voice note"
              className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 shadow-md transition cursor-pointer active:scale-95 ${
                recordingVoice
                  ? 'bg-rose-500 text-white'
                  : 'bg-[#21C063] hover:bg-[#25D366] text-[#0B141A]'
              }`}
            >
              {recordingVoice ? (
                <Stop size={20} weight="fill" />
              ) : (
                <Microphone size={21} weight="fill" />
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="p-3 bg-[#202C33] border-t border-[#222D34] text-center text-xs text-[#8696A0]">
          Only admins can send messages in this space.
        </div>
      )}

      {/* Emoji / Sticker Picker */}
      {emojiOpen && (
        <div className="p-3 bg-[#12141B] border-t border-white/[0.08] space-y-2">
          <div className="flex flex-wrap gap-2">
            {QUICK_REACTIONS.concat(['🎉', '😎', '💯', '🔥', '✅', '🚀']).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setDraft((d) => `${d}${em}`)}
                className="text-xl p-1 hover:bg-white/[0.06] rounded cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1 border-t border-white/[0.06] overflow-x-auto">
            <span className="text-[10px] text-zinc-500 uppercase shrink-0">Stickers:</span>
            {STICKERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  onSendMessage({ text: '', attachment: { type: 'sticker', name: s } });
                  setEmojiOpen(false);
                }}
                className="text-2xl p-1 hover:bg-white/[0.06] rounded cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attach Menu */}
      {attachOpen && (
        <div className="p-3 bg-[#12141B] border-t border-white/[0.08] space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hdNext}
                onChange={(e) => setHdNext(e.target.checked)}
                className="accent-emerald-500"
              />
              HD Quality
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={viewOnceNext}
                onChange={(e) => setViewOnceNext(e.target.checked)}
                className="accent-emerald-500"
              />
              View-Once (1)
            </label>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <ImageIcon size={18} className="text-emerald-400" />
              Photo/Vid
            </button>
            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <FileText size={18} className="text-blue-400" />
              Document
            </button>
            <button
              type="button"
              onClick={() => {
                onSendMessage({
                  text: '',
                  attachment: { type: 'video_note', durationSec: 6 },
                });
                setAttachOpen(false);
              }}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <VideoCamera size={18} className="text-teal-400" />
              Video Note
            </button>
            <button
              type="button"
              onClick={() => setPollOpen(true)}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <Plus size={18} className="text-amber-400" />
              Poll
            </button>
            <button
              type="button"
              onClick={() => setEventOpen(true)}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <CalendarBlank size={18} className="text-violet-400" />
              Event
            </button>
            <button
              type="button"
              onClick={() => {
                onSendMessage({
                  text: '',
                  attachment: { type: 'location', label: 'Main Campus Block', isLive: false },
                });
                setAttachOpen(false);
              }}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <MapPin size={18} className="text-rose-400" />
              Location
            </button>
            <button
              type="button"
              onClick={() => {
                onSendMessage({
                  text: '',
                  attachment: {
                    type: 'contact',
                    contactName: currentUser.name,
                    contactEmail: currentUser.email,
                  },
                });
                setAttachOpen(false);
              }}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
            >
              <UserCircle size={18} className="text-sky-400" />
              Contact
            </button>
            <button
              type="button"
              onClick={() => setAttachOpen(false)}
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex flex-col items-center gap-1 text-[10px] text-zinc-400 cursor-pointer"
            >
              <X size={18} />
              Close
            </button>
          </div>
        </div>
      )}

      {/* Selected Message Action Sheet */}
      {selectedMsg && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setSelectedMsg(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-2 text-xs animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Quick Reactions */}
            <div className="flex justify-around pb-2 border-b border-white/[0.08]">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(selectedMsg.id, emoji);
                    setSelectedMsg(null);
                  }}
                  className="text-xl p-1.5 hover:bg-white/[0.08] rounded-lg cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setReplyTo({
                  messageId: selectedMsg.id,
                  senderName: selectedMsg.senderName,
                  snippet: selectedMsg.text || `[${selectedMsg.attachment?.type ?? 'message'}]`,
                  fromGroupId: isGroup ? roomId : undefined,
                  fromGroupName: isGroup ? title : undefined,
                });
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <PaperPlaneRight size={15} className="text-emerald-400" /> Reply
            </button>

            {isGroup && selectedMsg.senderId !== currentUser.id && (
              <button
                type="button"
                onClick={() => {
                  onReplyPrivately(selectedMsg.senderId, {
                    messageId: selectedMsg.id,
                    senderName: selectedMsg.senderName,
                    snippet: selectedMsg.text || `[${selectedMsg.attachment?.type ?? 'message'}]`,
                    fromGroupId: roomId,
                    fromGroupName: title,
                  });
                  setSelectedMsg(null);
                }}
                className="w-full min-h-[40px] px-3 rounded-xl hover:bg-emerald-500/10 text-emerald-300 flex items-center gap-2.5 cursor-pointer"
              >
                <LockKey size={15} /> Reply privately
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedMsg.text || '');
                showToast('Copied');
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <Copy size={15} /> Copy
            </button>

            <button
              type="button"
              onClick={() => {
                setForwardMsg(selectedMsg);
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <ShareFat size={15} /> Forward
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleStar(selectedMsg.id);
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <Star size={15} className="text-amber-400" />
              {(selectedMsg.starredBy ?? []).includes(currentUser.id) ? 'Unstar' : 'Star'}
            </button>

            <button
              type="button"
              onClick={() => {
                onPinMessage(selectedMsg.id, selectedMsg.pinned ? null : 24);
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <PushPin size={15} className="text-emerald-400" />
              {selectedMsg.pinned ? 'Unpin' : 'Pin (24h)'}
            </button>

            {selectedMsg.senderId === currentUser.id && !selectedMsg.deletedForEveryone && (
              <button
                type="button"
                onClick={() => {
                  setEditingMsgId(selectedMsg.id);
                  setDraft(selectedMsg.text);
                  setSelectedMsg(null);
                }}
                className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
              >
                <PencilSimple size={15} /> Edit
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMsgInfoModal(selectedMsg);
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <Info size={15} /> Message Info
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiSelectIds([selectedMsg.id]);
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
            >
              <Checks size={15} /> Select multiple
            </button>

            <button
              type="button"
              onClick={() => {
                onFlagMessage(selectedMsg.id, 'Reported from chat');
                showToast('Reported to Admin Console');
                setSelectedMsg(null);
              }}
              className="w-full min-h-[40px] px-3 rounded-xl hover:bg-amber-500/10 text-amber-300 flex items-center gap-2.5 cursor-pointer"
            >
              <Flag size={15} /> Report / Flag
            </button>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  onDeleteMessage(selectedMsg.id, 'for_me');
                  setSelectedMsg(null);
                }}
                className="min-h-[38px] rounded-xl bg-white/[0.04] text-rose-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash size={14} /> For me
              </button>
              {(selectedMsg.senderId === currentUser.id || currentUser.role === 'admin') && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMessage(selectedMsg.id, 'for_everyone');
                    setSelectedMsg(null);
                  }}
                  className="min-h-[38px] rounded-xl bg-rose-500/15 text-rose-300 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash size={14} /> Everyone
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Forward Modal */}
      {forwardMsg && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4"
          onClick={() => setForwardMsg(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-2 max-h-[75dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-sm text-white pb-2 border-b border-white/[0.08]">
              Forward to...
            </div>
            {allGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onForwardMessage(g.id, forwardMsg);
                  setForwardMsg(null);
                  showToast(`Forwarded to ${g.name}`);
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
              >
                Group · {g.name}
              </button>
            ))}
            {allDms
              .filter((d) => d.participantIds.includes(currentUser.id))
              .map((d) => {
                const peerId = d.participantIds.find((id) => id !== currentUser.id) ?? currentUser.id;
                const peer = allUsers.find((u) => u.id === peerId);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onForwardMessage(d.id, forwardMsg);
                      setForwardMsg(null);
                      showToast(`Forwarded to ${peer?.name ?? 'DM'}`);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
                  >
                    DM · {peer?.id === currentUser.id ? 'You' : peer?.name ?? 'User'}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Message Info Modal */}
      {msgInfoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setMsgInfoModal(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-2 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-white">Message Info</div>
            <div className="text-zinc-400">
              Read by: {(msgInfoModal.readBy ?? []).length} · Delivered to:{' '}
              {(msgInfoModal.deliveredTo ?? []).length}
            </div>
            <div className="text-[11px] text-zinc-500">
              Sent {new Date(msgInfoModal.createdAt).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Quick Sender Profile Sheet */}
      {senderProfile && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4"
          onClick={() => setSenderProfile(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-[#12141B] border border-white/[0.1] p-5 space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-14 w-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-lg font-bold text-emerald-300">
              {senderProfile.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-bold text-white">{senderProfile.name}</div>
              <div className="text-[11px] text-zinc-400">{senderProfile.email}</div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  onOpenDmWithUser(senderProfile.id);
                  setSenderProfile(null);
                }}
                className="p-2 rounded-xl bg-emerald-500/15 text-emerald-300 font-semibold cursor-pointer"
              >
                DM
              </button>
              <button
                type="button"
                onClick={() => {
                  setCallMode('audio');
                  setSenderProfile(null);
                }}
                className="p-2 rounded-xl bg-white/[0.06] text-zinc-200 cursor-pointer"
              >
                Audio
              </button>
              <button
                type="button"
                onClick={() => {
                  setCallMode('video');
                  setSenderProfile(null);
                }}
                className="p-2 rounded-xl bg-white/[0.06] text-zinc-200 cursor-pointer"
              >
                Video
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onToggleBlockUser(senderProfile.id);
                setSenderProfile(null);
              }}
              className="w-full min-h-[38px] rounded-xl bg-rose-500/10 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Prohibit size={14} />
              {blockedUserIds.includes(senderProfile.id) ? 'Unblock User' : 'Block User'}
            </button>
          </div>
        </div>
      )}

      {/* Room / DM Info Drawer */}
      {infoOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setInfoOpen(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-[#111b21] border-l border-[#222d34] p-4 flex flex-col gap-3 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">{title}</h3>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-[10px]">
              {(['media', 'docs', 'links', 'polls', 'starred', 'members'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInfoTab(t)}
                  className={`px-2.5 py-1.5 rounded-lg capitalize font-semibold shrink-0 cursor-pointer ${
                    infoTab === t ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/[0.04] text-zinc-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex-1 text-xs space-y-2">
              {infoTab === 'media' &&
                visibleMessages
                  .filter((m) => m.attachment?.type === 'image' || m.attachment?.type === 'video')
                  .map((m) => (
                    <div key={m.id} className="p-2 rounded-lg bg-white/[0.03] truncate">
                      {m.attachment?.name}
                    </div>
                  ))}
              {infoTab === 'docs' &&
                visibleMessages
                  .filter((m) => m.attachment?.type === 'document')
                  .map((m) => (
                    <div key={m.id} className="p-2 rounded-lg bg-white/[0.03] truncate">
                      {m.attachment?.name}
                    </div>
                  ))}
              {infoTab === 'links' &&
                visibleMessages
                  .flatMap((m) => extractUrls(m.text))
                  .map((u, i) => (
                    <div key={i} className="p-2 rounded-lg bg-white/[0.03] flex items-center gap-2 truncate text-sky-400">
                      <LinkIcon size={12} /> {u}
                    </div>
                  ))}
              {infoTab === 'polls' &&
                visibleMessages
                  .filter((m) => m.attachment?.type === 'poll' || m.attachment?.type === 'event')
                  .map((m) => (
                    <div key={m.id} className="p-2 rounded-lg bg-white/[0.03] truncate">
                      {m.attachment?.question ?? m.attachment?.title}
                    </div>
                  ))}
              {infoTab === 'starred' &&
                visibleMessages
                  .filter((m) => (m.starredBy ?? []).includes(currentUser.id))
                  .map((m) => (
                    <div key={m.id} className="p-2 rounded-lg bg-white/[0.03] truncate">
                      {m.text || `[${m.attachment?.type}]`}
                    </div>
                  ))}
              {infoTab === 'members' &&
                allUsers.map((u) => (
                  <div key={u.id} className="p-2 rounded-lg bg-white/[0.03] flex justify-between">
                    <span>{u.name}</span>
                    <span className="text-zinc-500">{u.role}</span>
                  </div>
                ))}
            </div>

            {/* Settings */}
            <div className="pt-3 border-t border-white/[0.08] space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] text-zinc-400 uppercase mb-1">Wallpaper</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {WALLPAPERS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onUpdateRoomPrefs({ wallpaper: w.id })}
                      className={`py-1.5 rounded-lg text-[10px] border cursor-pointer ${
                        (roomPrefs.wallpaper ?? 'obsidian') === w.id
                          ? 'border-emerald-500 text-emerald-300'
                          : 'border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-300">Disappearing</span>
                <select
                  value={roomPrefs.disappearingTimer ?? 'off'}
                  onChange={(e) =>
                    onUpdateRoomPrefs({ disappearingTimer: e.target.value as DisappearingTimer })
                  }
                  className="rounded-lg bg-[#09090B] border border-white/[0.08] px-2 py-1 text-zinc-200"
                >
                  <option value="off">Off</option>
                  <option value="24h">24h</option>
                  <option value="7d">7d</option>
                  <option value="90d">90d</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = lockPin ? null : window.prompt('Set 4-digit PIN:')?.slice(0, 4) || null;
                  onUpdateRoomPrefs({ lockPin: next });
                }}
                className="w-full min-h-[38px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LockKey size={14} /> {lockPin ? 'Remove Chat PIN' : 'Lock Chat (PIN)'}
              </button>

              <button
                type="button"
                onClick={() => exportChatAsTxt(title, visibleMessages)}
                className="w-full min-h-[38px] rounded-xl bg-emerald-500/15 text-emerald-300 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DownloadSimple size={14} /> Export Chat (.txt)
              </button>

              {onEditGroup && currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setInfoOpen(false);
                    onEditGroup();
                  }}
                  className="w-full min-h-[38px] rounded-xl bg-white/[0.06] text-white cursor-pointer"
                >
                  Edit Group Settings
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClearRoom();
                  setInfoOpen(false);
                  showToast('Chat cleared');
                }}
                className="w-full min-h-[38px] rounded-xl bg-rose-500/10 text-rose-300 cursor-pointer"
              >
                Clear Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Poll Creator Modal */}
      {pollOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPollOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-white">Create Poll</h3>
            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Ask a question..."
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-white"
            />
            {pollOpts.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                value={opt}
                onChange={(e) =>
                  setPollOpts((prev) => prev.map((p, i) => (i === idx ? e.target.value : p)))
                }
                placeholder={`Option ${idx + 1}`}
                className="w-full min-h-[38px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-white"
              />
            ))}
            <button
              type="button"
              onClick={() => setPollOpts((p) => [...p, ''])}
              className="text-emerald-400 font-semibold cursor-pointer"
            >
              + Add Option
            </button>
            <div className="flex justify-between">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pollMulti}
                  onChange={(e) => setPollMulti(e.target.checked)}
                />
                Multiple choice
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pollAnon}
                  onChange={(e) => setPollAnon(e.target.checked)}
                />
                Anonymous
              </label>
            </div>
            <button
              type="button"
              onClick={handleCreatePoll}
              className="w-full min-h-[40px] rounded-xl bg-emerald-500 text-zinc-950 font-bold cursor-pointer"
            >
              Send Poll
            </button>
          </div>
        </div>
      )}

      {/* Event Creator Modal */}
      {eventOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setEventOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-white">Create Event</h3>
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Event title"
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-white"
            />
            <input
              type="text"
              value={eventStarts}
              onChange={(e) => setEventStarts(e.target.value)}
              placeholder="Date & time (e.g. Fri 5:00 PM)"
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-white"
            />
            <input
              type="text"
              value={eventVenue}
              onChange={(e) => setEventVenue(e.target.value)}
              placeholder="Venue"
              className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-white"
            />
            <button
              type="button"
              onClick={handleCreateEvent}
              className="w-full min-h-[40px] rounded-xl bg-emerald-500 text-zinc-950 font-bold cursor-pointer"
            >
              Send Event
            </button>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <img src={lightboxUrl} alt="Preview" className="max-h-[90dvh] max-w-full rounded-xl" />
        </div>
      )}

      {/* Simulated Call Overlay */}
      {callMode && (
        <div className="fixed inset-0 z-50 bg-[#09090B]/95 backdrop-blur-md flex flex-col items-center justify-center gap-6 p-6">
          <div className="h-24 w-24 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 flex items-center justify-center text-3xl font-bold text-emerald-300">
            {title.slice(0, 1).toUpperCase()}
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-white">{title}</div>
            <div className="text-xs text-emerald-400 tabular-nums mt-1">
              {callMode === 'video' ? 'Video Call' : 'Audio Call'} · {formatDuration(callSeconds)}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCallMuted((m) => !m)}
              className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer ${
                callMuted ? 'bg-amber-500 text-zinc-950' : 'bg-white/[0.1] text-white'
              }`}
            >
              <Microphone size={20} />
            </button>
            <button
              type="button"
              onClick={() => setCallMode(null)}
              className="h-14 w-14 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center cursor-pointer"
            >
              <Phone size={24} className="rotate-[135deg]" weight="fill" />
            </button>
            <button
              type="button"
              className="h-12 w-12 rounded-full bg-white/[0.1] text-white flex items-center justify-center cursor-pointer"
            >
              <SpeakerHigh size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
