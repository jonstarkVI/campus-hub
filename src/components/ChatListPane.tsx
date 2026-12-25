import { useMemo, useRef, useState } from 'react';
import {
  Bed,
  BellSlash,
  Buildings,
  CaretDown,
  Checks,
  Copy,
  Globe,
  LockKey,
  MagnifyingGlass,
  NotePencil,
  PencilSimple,
  Plus,
  PushPin,
  Trash,
  UserCircle,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import type {
  Department,
  DirectMessageThread,
  Group,
  HostelBlock,
  Message,
  RoomPreferences,
  User,
} from '../types/campus';

export type ChatFilterPill = 'all' | 'unread' | 'pinned' | 'groups' | 'dms';

export interface UnifiedChatRow {
  roomId: string;
  kind: 'group' | 'dm';
  title: string;
  subtitle: string;
  draftText?: string;
  timestamp: string;
  sortTime: number;
  isPinned: boolean;
  isMuted: boolean;
  isUnread: boolean;
  isLocked: boolean;
  isLastMine: boolean;
  isOnline?: boolean;
  scope?: Group['scope'];
  scopeBadge?: string;
  group?: Group;
  dm?: DirectMessageThread;
  peerId?: string;
}

interface ChatListPaneProps {
  mode: 'chats' | 'dms';
  currentUser: User;
  users: User[];
  departments: Department[];
  hostelBlocks: HostelBlock[];
  visibleGroups: Group[];
  dms: DirectMessageThread[];
  messagesByRoom: Record<string, Message[]>;
  roomPrefsByRoom?: Record<string, RoomPreferences>;
  pinnedKeys: string[];
  activeRoomId: string | null;
  readReceipts: boolean;
  onSelectGroup: (group: Group) => void;
  onSelectDm: (dm: DirectMessageThread) => void;
  onOpenSelfDm: () => void;
  onNewMessage: () => void;
  onAdminCreate: () => void;
  onTogglePinRow: (row: UnifiedChatRow) => void;
  onToggleMuteDm?: (dmId: string, currentMuted: boolean) => void;
  onToggleUnreadDm?: (dmId: string, currentUnread: boolean) => void;
  onCopyLinkRow?: (row: UnifiedChatRow) => void;
  onEditGroup?: (group: Group) => void;
  onDeleteGroup?: (groupId: string) => void;
}

function formatWaTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ChatListPane({
  mode,
  currentUser,
  users,
  departments,
  hostelBlocks,
  visibleGroups,
  dms,
  messagesByRoom,
  roomPrefsByRoom,
  pinnedKeys,
  activeRoomId,
  readReceipts,
  onSelectGroup,
  onSelectDm,
  onOpenSelfDm,
  onNewMessage,
  onAdminCreate,
  onTogglePinRow,
  onToggleMuteDm,
  onToggleUnreadDm,
  onCopyLinkRow,
  onEditGroup,
  onDeleteGroup,
}: ChatListPaneProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ChatFilterPill>(mode === 'dms' ? 'dms' : 'all');
  const [contextRow, setContextRow] = useState<UnifiedChatRow | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const isAdmin = currentUser.role === 'admin';

  function buildScopeBadge(group: Group): string | undefined {
    if (!isAdmin) return undefined;
    if (group.scope === 'universal') return 'Universal';
    if (group.scope === 'hostel') {
      if (group.visibility.hostelTypes.includes('day_scholar')) return 'Day Scholar';
      const blkId = group.visibility.hostelBlockIds[0];
      const blk = blkId ? hostelBlocks.find((b) => b.id === blkId) : undefined;
      const prefix = group.visibility.hostelTypes.includes('womens') ? "Women's" : "Men's";
      return blk ? `${prefix} ${blk.name}` : prefix;
    }
    const deptId = group.visibility.departmentIds[0];
    const dept = deptId ? departments.find((d) => d.id === deptId)?.name : undefined;
    const yr = group.visibility.years.length > 0 ? ` · Yr ${group.visibility.years.join(',')}` : '';
    return dept ? `${dept}${yr}` : 'Dept';
  }

  const rows = useMemo<UnifiedChatRow[]>(() => {
    const groupRows: UnifiedChatRow[] =
      mode === 'dms'
        ? []
        : visibleGroups.map((g) => {
            const msgs = messagesByRoom[g.id] ?? [];
            const last = msgs[msgs.length - 1];
            const draft = roomPrefsByRoom?.[g.id]?.draft?.trim();
            const snippet = last
              ? last.deletedForEveryone
                ? 'This message was deleted'
                : `${last.senderId === currentUser.id ? 'You: ' : `${last.senderName}: `}${
                    last.text || (last.attachment ? `[${last.attachment.type}]` : '')
                  }`
              : g.description || `${g.kind ?? 'chat'} · No messages yet`;
            const ts = last?.createdAt ?? g.createdAt;
            return {
              roomId: g.id,
              kind: 'group',
              title: g.name,
              subtitle: snippet,
              draftText: draft || undefined,
              timestamp: formatWaTimestamp(ts),
              sortTime: new Date(ts).getTime(),
              isPinned: pinnedKeys.includes(`group:${g.id}`),
              isMuted: false,
              isUnread: false,
              isLocked: Boolean(roomPrefsByRoom?.[g.id]?.lockPin),
              isLastMine: last?.senderId === currentUser.id,
              scope: g.scope,
              scopeBadge: buildScopeBadge(g),
              group: g,
            };
          });

    const dmRows: UnifiedChatRow[] = dms
      .filter((d) => d.participantIds.includes(currentUser.id) && !d.archived)
      .map((d) => {
        const peerId =
          d.participantIds[0] === currentUser.id ? d.participantIds[1] : d.participantIds[0];
        const peer = users.find((u) => u.id === peerId);
        const isSelf = peerId === currentUser.id;
        const msgs = messagesByRoom[d.id] ?? [];
        const last = msgs[msgs.length - 1];
        const draft = roomPrefsByRoom?.[d.id]?.draft?.trim();
        const snippet = last
          ? last.deletedForEveryone
            ? 'This message was deleted'
            : last.text || (last.attachment ? `[${last.attachment.type}]` : '')
          : 'Tap to start chatting';
        const ts = last?.createdAt ?? d.updatedAt;
        return {
          roomId: d.id,
          kind: 'dm',
          title: isSelf ? 'You (Message Yourself)' : peer?.name ?? 'Direct Message',
          subtitle: snippet,
          draftText: draft || undefined,
          timestamp: formatWaTimestamp(ts),
          sortTime: new Date(ts).getTime(),
          isPinned: Boolean(d.pinned) || pinnedKeys.includes(`dm:${d.id}`),
          isMuted: Boolean(d.muted),
          isUnread: Boolean(d.unread),
          isLocked: Boolean(d.lockPin) || Boolean(roomPrefsByRoom?.[d.id]?.lockPin),
          isLastMine: last?.senderId === currentUser.id,
          isOnline: !isSelf,
          dm: d,
          peerId,
        };
      });

    const merged = [...groupRows, ...dmRows];
    const q = search.trim().toLowerCase();

    return merged
      .filter((row) => {
        if (
          q &&
          !row.title.toLowerCase().includes(q) &&
          !row.subtitle.toLowerCase().includes(q) &&
          !(row.scopeBadge ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        if (filter === 'unread') return row.isUnread;
        if (filter === 'pinned') return row.isPinned;
        if (filter === 'groups') return row.kind === 'group';
        if (filter === 'dms') return row.kind === 'dm';
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.sortTime - a.sortTime;
      });
  }, [
    mode,
    visibleGroups,
    dms,
    messagesByRoom,
    roomPrefsByRoom,
    pinnedKeys,
    users,
    departments,
    hostelBlocks,
    currentUser.id,
    search,
    filter,
    isAdmin,
  ]);

  const filterOptions: { key: ChatFilterPill; label: string }[] =
    mode === 'dms'
      ? [
          { key: 'dms', label: 'All' },
          { key: 'unread', label: 'Unread' },
          { key: 'pinned', label: 'Pinned' },
        ]
      : [
          { key: 'all', label: 'All' },
          { key: 'unread', label: 'Unread' },
          { key: 'pinned', label: 'Pinned' },
          { key: 'groups', label: 'Groups' },
          { key: 'dms', label: 'DMs' },
        ];

  function cancelPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  }

  return (
    <div className="flex flex-col h-full bg-[#111b21]">
      {/* Desktop Pane Header */}
      <div className="hidden md:flex items-center justify-between px-4 h-[60px] shrink-0 bg-[#111b21]">
        <h2 className="text-[22px] font-bold text-[#e9edef] tracking-tight">
          {mode === 'dms' ? 'DMs' : 'Chats'}
        </h2>
        <div className="flex items-center gap-1">
          {isAdmin && mode === 'chats' ? (
            <button
              type="button"
              onClick={onAdminCreate}
              title="Create Group or Folder"
              className="h-9 w-9 rounded-full hover:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] flex items-center justify-center cursor-pointer"
            >
              <Plus size={20} weight="bold" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewMessage}
              title="New Message"
              className="h-9 w-9 rounded-full hover:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] flex items-center justify-center cursor-pointer"
            >
              <NotePencil size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Rounded Search Pill */}
      <div className="px-3 pt-2 pb-2 shrink-0">
        <div className="relative flex items-center">
          <MagnifyingGlass
            size={16}
            className="absolute left-3.5 text-[#8696a0] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={mode === 'dms' ? 'Search direct messages...' : 'Search or start new chat'}
            className="w-full h-9 rounded-lg bg-[#202c33] pl-10 pr-3 text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/60"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto shrink-0 border-b border-[#222d34]">
        {filterOptions.map((opt) => {
          const active = filter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-[#00a884]/20 text-[#00a884]'
                  : 'bg-[#202c33] text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable WhatsApp Rows */}
      <div className="flex-1 overflow-y-auto pb-24 md:pb-4">
        {mode === 'dms' && (
          <button
            type="button"
            onClick={onOpenSelfDm}
            className="w-full h-[72px] px-3 flex items-center gap-3 hover:bg-[#202c33] transition text-left cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#005c4b] flex items-center justify-center text-[#e9edef] font-bold text-base shrink-0">
              {currentUser.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0 h-full flex flex-col justify-center border-b border-[#222d34]">
              <div className="text-[16px] font-medium text-[#e9edef] truncate">
                You (Message Yourself)
              </div>
              <div className="text-[13px] text-[#8696a0] truncate">
                Save notes, links &amp; files privately
              </div>
            </div>
          </button>
        )}

        {rows.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm text-[#8696a0]">
              {search
                ? `No results for "${search}"`
                : mode === 'dms'
                  ? 'No direct messages yet.'
                  : 'No chats available yet.'}
            </p>
            <button
              type="button"
              onClick={mode === 'dms' || !isAdmin ? onNewMessage : onAdminCreate}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00a884] text-[#111b21] text-xs font-bold cursor-pointer"
            >
              {mode === 'dms' || !isAdmin ? (
                <>
                  <NotePencil size={14} weight="bold" /> New Message
                </>
              ) : (
                <>
                  <Plus size={14} weight="bold" /> Create First Group
                </>
              )}
            </button>
          </div>
        ) : (
          rows.map((row) => {
            const active = activeRoomId === row.roomId;
            const AvatarIcon =
              row.kind === 'dm'
                ? UserCircle
                : row.scope === 'hostel'
                  ? Bed
                  : row.scope === 'universal'
                    ? Globe
                    : row.scope === 'department'
                      ? Buildings
                      : UsersThree;

            return (
              <div
                key={row.roomId}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => {
                  longPressedRef.current = false;
                  pressOriginRef.current = { x: e.clientX, y: e.clientY };
                  longPressTimerRef.current = window.setTimeout(() => {
                    longPressedRef.current = true;
                    setContextRow(row);
                    cancelPress();
                  }, 450);
                }}
                onPointerMove={(e) => {
                  if (!pressOriginRef.current) return;
                  if (
                    Math.abs(e.clientX - pressOriginRef.current.x) > 10 ||
                    Math.abs(e.clientY - pressOriginRef.current.y) > 10
                  ) {
                    cancelPress();
                  }
                }}
                onPointerUp={cancelPress}
                onPointerCancel={cancelPress}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextRow(row);
                }}
                onClick={() => {
                  if (longPressedRef.current) {
                    longPressedRef.current = false;
                    return;
                  }
                  if (row.group) onSelectGroup(row.group);
                  else if (row.dm) onSelectDm(row.dm);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (row.group) onSelectGroup(row.group);
                    else if (row.dm) onSelectDm(row.dm);
                  }
                }}
                className={`group w-full h-[72px] pl-3 pr-3 flex items-center gap-3 text-left transition cursor-pointer select-none ${
                  active ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                }`}
              >
                {/* 48x48 Avatar */}
                <div className="relative shrink-0">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center ${
                      row.kind === 'dm'
                        ? 'bg-[#2a3942] text-[#e9edef] font-semibold text-base'
                        : row.scope === 'hostel'
                          ? 'bg-amber-500/20 text-amber-300'
                          : row.scope === 'universal'
                            ? 'bg-[#00a884]/20 text-[#00a884]'
                            : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {row.kind === 'dm' ? (
                      row.title.slice(0, 1).toUpperCase()
                    ) : (
                      <AvatarIcon size={24} weight="fill" />
                    )}
                  </div>
                  {row.kind === 'dm' && row.isOnline && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#00a884] ring-2 ring-[#111b21]" />
                  )}
                </div>

                {/* Inset divider column */}
                <div className="flex-1 min-w-0 h-full flex flex-col justify-center border-b border-[#222d34]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[16px] font-medium text-[#e9edef] truncate">
                        {row.title}
                      </span>
                      {row.scopeBadge && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#202c33] border border-[#222d34] text-[9px] font-medium text-[#8696a0] shrink-0">
                          {row.scopeBadge}
                        </span>
                      )}
                      {row.isLocked && <LockKey size={13} className="text-[#8696a0] shrink-0" />}
                    </div>
                    <span
                      className={`text-[11px] tabular-nums shrink-0 ${
                        row.isUnread ? 'text-[#00a884] font-semibold' : 'text-[#8696a0]'
                      }`}
                    >
                      {row.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[13px] text-[#8696a0] truncate flex items-center gap-1 min-w-0">
                      {row.draftText ? (
                        <>
                          <span className="text-[#00a884] font-semibold shrink-0">Draft:</span>
                          <span className="truncate">{row.draftText}</span>
                        </>
                      ) : (
                        <>
                          {row.isLastMine && (
                            <Checks
                              size={15}
                              className={`shrink-0 ${
                                readReceipts ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                              }`}
                            />
                          )}
                          <span className="truncate">{row.subtitle}</span>
                        </>
                      )}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {row.isMuted && <BellSlash size={14} className="text-[#8696a0]" />}
                      {row.isPinned && (
                        <PushPin size={14} weight="fill" className="text-[#8696a0]" />
                      )}
                      {row.isUnread && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#00a884] text-[#111b21] text-[10px] font-bold flex items-center justify-center">
                          1
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setContextRow(row);
                        }}
                        aria-label="Chat options"
                        className="hidden md:group-hover:flex h-5 w-5 rounded hover:bg-[#2a3942] items-center justify-center text-[#8696a0] cursor-pointer"
                      >
                        <CaretDown size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* WhatsApp-Style Context Menu Sheet */}
      {contextRow && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
          onClick={() => setContextRow(null)}
        >
          <div
            className="w-full sm:max-w-xs rounded-t-3xl sm:rounded-2xl bg-[#202c33] border border-[#222d34] p-4 space-y-1 shadow-2xl text-sm animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pb-2 mb-1 border-b border-[#222d34] flex items-center justify-between gap-2">
              <span className="font-bold text-[#e9edef] truncate">{contextRow.title}</span>
              <button
                type="button"
                onClick={() => setContextRow(null)}
                className="p-1 text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onTogglePinRow(contextRow);
                setContextRow(null);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-[#e9edef] flex items-center gap-3 cursor-pointer"
            >
              <PushPin size={17} className="text-[#00a884]" />
              {contextRow.isPinned ? 'Unpin chat' : 'Pin chat'}
            </button>
            {contextRow.dm && onToggleMuteDm && (
              <button
                type="button"
                onClick={() => {
                  onToggleMuteDm(contextRow.dm!.id, contextRow.isMuted);
                  setContextRow(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-[#e9edef] flex items-center gap-3 cursor-pointer"
              >
                <BellSlash size={17} className="text-[#8696a0]" />
                {contextRow.isMuted ? 'Unmute notifications' : 'Mute notifications'}
              </button>
            )}
            {contextRow.dm && onToggleUnreadDm && (
              <button
                type="button"
                onClick={() => {
                  onToggleUnreadDm(contextRow.dm!.id, contextRow.isUnread);
                  setContextRow(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-[#e9edef] flex items-center gap-3 cursor-pointer"
              >
                <Checks size={17} className="text-[#53bdeb]" />
                {contextRow.isUnread ? 'Mark as read' : 'Mark as unread'}
              </button>
            )}
            {onCopyLinkRow && (
              <button
                type="button"
                onClick={() => {
                  onCopyLinkRow(contextRow);
                  setContextRow(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-[#e9edef] flex items-center gap-3 cursor-pointer"
              >
                <Copy size={17} className="text-[#8696a0]" />
                Copy link
              </button>
            )}
            {isAdmin && contextRow.group && onEditGroup && (
              <button
                type="button"
                onClick={() => {
                  onEditGroup(contextRow.group!);
                  setContextRow(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-[#e9edef] flex items-center gap-3 cursor-pointer"
              >
                <PencilSimple size={17} className="text-[#8696a0]" />
                Edit group
              </button>
            )}
            {isAdmin && contextRow.group && onDeleteGroup && (
              <button
                type="button"
                onClick={() => {
                  onDeleteGroup(contextRow.group!.id);
                  setContextRow(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/15 text-rose-300 flex items-center gap-3 cursor-pointer"
              >
                <Trash size={17} />
                Delete group
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
