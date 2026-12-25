import { useMemo, useRef, useState } from 'react';
import {
  Bed,
  BellSlash,
  Buildings,
  CaretDown,
  CaretRight,
  Checks,
  Copy,
  Folder as FolderIcon,
  FolderOpen,
  Globe,
  LockKey,
  MagnifyingGlass,
  NotePencil,
  PencilSimple,
  Plus,
  PushPin,
  Trash,
  X,
} from '@phosphor-icons/react';
import { getDeterministicAvatarClass, getInitials } from '../utils/avatar';
import type {
  Department,
  DeptSection,
  DirectMessageThread,
  Folder,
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
  visibleFolders: Folder[];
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

const DEPT_SUBSECTIONS: { key: DeptSection; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'core', label: 'Core' },
  { key: 'elective', label: 'Elective' },
];

function formatWaTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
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
  visibleFolders,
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

  // Collapsible states
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const isAdmin = currentUser.role === 'admin';
  const q = search.trim().toLowerCase();

  function toggleSection(key: string) {
    setCollapsedSections((p) => ({ ...p, [key]: !p[key] }));
  }

  function toggleFolder(id: string) {
    setExpandedFolders((p) => ({ ...p, [id]: !p[id] }));
  }

  function buildScopeBadge(group: Group): string | undefined {
    if (!isAdmin) return undefined;
    if (group.visibility.years.length > 0 && group.scope === 'department') {
      return `Yr ${group.visibility.years.join(',')}`;
    }
    if (group.scope === 'hostel') {
      if (group.visibility.hostelTypes.includes('day_scholar')) return 'Day Scholar';
      const blkId = group.visibility.hostelBlockIds[0];
      const blk = blkId ? hostelBlocks.find((b) => b.id === blkId) : undefined;
      const prefix = group.visibility.hostelTypes.includes('womens') ? "W'" : "M'";
      return blk ? `${prefix} ${blk.name}` : undefined;
    }
    return undefined;
  }

  const groupRowMap = useMemo(() => {
    const map = new Map<string, UnifiedChatRow>();
    for (const g of visibleGroups) {
      const msgs = messagesByRoom[g.id] ?? [];
      const last = msgs[msgs.length - 1];
      const draft = roomPrefsByRoom?.[g.id]?.draft?.trim();
      const snippet = last
        ? last.deletedForEveryone
          ? 'This message was deleted'
          : `${last.senderId === currentUser.id ? 'You: ' : `${last.senderName}: `}${
              last.text || (last.attachment ? `[${last.attachment.type}]` : '')
            }`
        : g.description || 'No messages yet';
      const ts = last?.createdAt ?? g.createdAt;
      map.set(g.id, {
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
      });
    }
    return map;
  }, [visibleGroups, messagesByRoom, roomPrefsByRoom, pinnedKeys, currentUser.id, isAdmin, hostelBlocks]);

  const dmRows = useMemo<UnifiedChatRow[]>(() => {
    return dms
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
          kind: 'dm' as const,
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
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.sortTime - a.sortTime;
      });
  }, [dms, users, messagesByRoom, roomPrefsByRoom, pinnedKeys, currentUser.id]);

  function matchesRowSearch(row: UnifiedChatRow): boolean {
    if (!q) return true;
    return (
      row.title.toLowerCase().includes(q) ||
      row.subtitle.toLowerCase().includes(q) ||
      (row.scopeBadge ?? '').toLowerCase().includes(q)
    );
  }

  function sortRows(list: UnifiedChatRow[]): UnifiedChatRow[] {
    return [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.sortTime - a.sortTime;
    });
  }

  function cancelPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  }

  function renderChatRow(row: UnifiedChatRow, indented = false) {
    const active = activeRoomId === row.roomId;
    const ScopeBadgeIcon =
      row.scope === 'hostel' ? Bed : row.scope === 'universal' ? Globe : Buildings;
    const avatarStyle = getDeterministicAvatarClass(row.roomId + row.title);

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
        className={`group w-full min-h-[72px] py-3 ${
          indented ? 'pl-9' : 'pl-4'
        } pr-4 flex items-center gap-3.5 text-left transition cursor-pointer select-none ${
          active ? 'bg-[#2A3942]' : 'hover:bg-[#202C33]/70 active:bg-[#202C33]'
        }`}
      >
        {/* 48x48 Distinct Deterministic Circular Avatar */}
        <div className="relative shrink-0">
          <div
            className={`h-12 w-12 rounded-full border flex items-center justify-center font-semibold text-[15px] tracking-tight ${avatarStyle}`}
          >
            {getInitials(row.title)}
          </div>
          {row.kind === 'dm' && row.isOnline && (
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#21C063] ring-2 ring-[#0B141A] md:ring-[#111B21]" />
          )}
          {row.kind === 'group' && row.scope && (
            <span
              className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#202C33] ring-2 ring-[#0B141A] md:ring-[#111B21] flex items-center justify-center text-[#8696A0]"
              title={row.scope}
            >
              <ScopeBadgeIcon size={9} weight="fill" />
            </span>
          )}
        </div>

        {/* Borderless modern content column */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[16px] font-medium text-[#E9EDEF] truncate leading-snug">
                {row.title}
              </span>
              {row.scopeBadge && (
                <span className="px-1.5 py-0.5 rounded bg-[#202C33] text-[9px] font-medium text-[#8696A0] shrink-0 tabular-nums">
                  {row.scopeBadge}
                </span>
              )}
              {row.isLocked && <LockKey size={12} className="text-[#8696A0] shrink-0" />}
            </div>
            <span
              className={`text-[12px] tabular-nums shrink-0 ${
                row.isUnread ? 'text-[#21C063] font-semibold' : 'text-[#8696A0]'
              }`}
            >
              {row.timestamp}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-[14px] text-[#8696A0] truncate flex items-center gap-1 min-w-0">
              {row.draftText ? (
                <>
                  <span className="text-[#21C063] font-semibold shrink-0">Draft:</span>
                  <span className="truncate">{row.draftText}</span>
                </>
              ) : (
                <>
                  {row.isLastMine && (
                    <Checks
                      size={15}
                      className={`shrink-0 ${
                        readReceipts ? 'text-[#53BDEB]' : 'text-[#8696A0]'
                      }`}
                    />
                  )}
                  <span
                    className={`truncate ${
                      row.subtitle === 'No messages yet' ? 'italic text-[#8696A0]/80' : ''
                    }`}
                  >
                    {row.subtitle}
                  </span>
                </>
              )}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {row.isMuted && <BellSlash size={14} className="text-[#8696A0]" />}
              {row.isPinned && <PushPin size={14} weight="fill" className="text-[#8696A0]" />}
              {row.isUnread && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#21C063] text-[#0B141A] text-[10px] font-bold flex items-center justify-center tabular-nums">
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
                className="hidden md:group-hover:flex h-5 w-5 rounded hover:bg-[#2A3942] items-center justify-center text-[#8696A0] cursor-pointer"
              >
                <CaretDown size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderFolderWithChildren(folder: Folder) {
    const childGroups = visibleGroups.filter((g) => g.parentId === folder.id);
    const childRows = sortRows(
      childGroups
        .map((g) => groupRowMap.get(g.id))
        .filter((r): r is UnifiedChatRow => Boolean(r))
        .filter(matchesRowSearch)
    );
    const folderMatches = !q || folder.name.toLowerCase().includes(q);
    if (q && !folderMatches && childRows.length === 0) return null;

    const expanded = Boolean(expandedFolders[folder.id] || (q && childRows.length > 0));
    const hasUnread = childRows.some((r) => r.isUnread);

    return (
      <div key={folder.id}>
        <button
          type="button"
          onClick={() => toggleFolder(folder.id)}
          className="w-full h-[52px] pl-3 pr-3 flex items-center gap-3 hover:bg-[#202c33] transition text-left cursor-pointer border-b border-[#222d34]/50"
        >
          <div className="h-9 w-9 rounded-lg bg-[#202c33] border border-[#222d34] flex items-center justify-center text-[#00a884] shrink-0">
            {expanded ? <FolderOpen size={18} weight="fill" /> : <FolderIcon size={18} weight="fill" />}
          </div>
          <span className="text-[14px] font-medium text-[#e9edef] truncate flex-1">
            {folder.name}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasUnread && <span className="h-2 w-2 rounded-full bg-[#00a884]" />}
            <span className="text-[11px] text-[#8696a0] tabular-nums">{childGroups.length}</span>
            {expanded ? (
              <CaretDown size={13} className="text-[#8696a0]" />
            ) : (
              <CaretRight size={13} className="text-[#8696a0]" />
            )}
          </div>
        </button>
        {expanded && childRows.map((row) => renderChatRow(row, true))}
      </div>
    );
  }

  function SectionHeader({
    sectionKey,
    label,
    count,
    hasUnread,
  }: {
    sectionKey: string;
    label: string;
    count: number;
    hasUnread?: boolean;
  }) {
    const collapsed = Boolean(collapsedSections[sectionKey]);
    return (
      <button
        type="button"
        onClick={() => toggleSection(sectionKey)}
        className="w-full px-3 py-2 bg-[#182229] border-y border-[#222d34]/80 flex items-center justify-between text-left cursor-pointer"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8696a0] flex items-center gap-1.5">
          {collapsed ? <CaretRight size={11} /> : <CaretDown size={11} />}
          <span className="truncate">{label}</span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {hasUnread && <span className="h-2 w-2 rounded-full bg-[#00a884]" />}
          <span className="text-[10px] text-[#8696a0] tabular-nums">{count}</span>
        </span>
      </button>
    );
  }

  function SubHeader({ label }: { label: string }) {
    return (
      <div className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8696a0]/80 bg-[#111b21] border-b border-[#222d34]/40">
        {label}
      </div>
    );
  }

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

  const useFlatMode =
    mode === 'dms' || filter === 'dms' || filter === 'unread' || filter === 'pinned';

  const flatRows = useMemo(() => {
    const allGroupRows = Array.from(groupRowMap.values());
    const combined =
      mode === 'dms' || filter === 'dms' ? dmRows : [...dmRows, ...allGroupRows];
    return sortRows(
      combined.filter((row) => {
        if (!matchesRowSearch(row)) return false;
        if (filter === 'unread') return row.isUnread;
        if (filter === 'pinned') return row.isPinned;
        if (filter === 'dms') return row.kind === 'dm';
        return true;
      })
    );
  }, [mode, filter, dmRows, groupRowMap, q]);

  // Organized Sections builder
  const showOrganized = !useFlatMode;
  const studentDeptName = currentUser.departmentId
    ? departments.find((d) => d.id === currentUser.departmentId)?.name
    : undefined;
  const studentBlock = currentUser.hostelBlockId
    ? hostelBlocks.find((b) => b.id === currentUser.hostelBlockId)
    : undefined;

  const filteredDms = sortRows(dmRows.filter(matchesRowSearch));
  const uniFolders = visibleFolders.filter((f) => f.scope === 'universal' && !f.parentId);
  const uniGroups = sortRows(
    visibleGroups
      .filter((g) => g.scope === 'universal' && !g.parentId)
      .map((g) => groupRowMap.get(g.id)!)
      .filter(Boolean)
      .filter(matchesRowSearch)
  );
  const uniCount = uniFolders.length + uniGroups.length;

  const mensBlocks = hostelBlocks.filter((b) => b.hostelType === 'mens');
  const womensBlocks = hostelBlocks.filter((b) => b.hostelType === 'womens');

  const totalVisibleItems =
    visibleGroups.length + visibleFolders.length + (filter === 'all' ? dmRows.length : 0);

  return (
    <div className="flex flex-col h-full bg-[#0B141A] md:bg-[#111B21]">
      {/* Desktop Pane Header */}
      <div className="hidden md:flex items-center justify-between px-4 h-[60px] shrink-0 bg-[#111B21]">
        <h2 className="text-[22px] font-bold text-[#E9EDEF] tracking-tight">
          {mode === 'dms' ? 'DMs' : 'Chats'}
        </h2>
        <div className="flex items-center gap-1">
          {isAdmin && mode === 'chats' ? (
            <button
              type="button"
              onClick={onAdminCreate}
              title="Create Group or Folder"
              className="h-9 w-9 rounded-full hover:bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF] flex items-center justify-center cursor-pointer"
            >
              <Plus size={20} weight="bold" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewMessage}
              title="New Message"
              className="h-9 w-9 rounded-full hover:bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF] flex items-center justify-center cursor-pointer"
            >
              <NotePencil size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Full-Width Rounded Search Pill */}
      <div className="px-4 pt-1 pb-2.5 shrink-0">
        <div className="relative flex items-center">
          <MagnifyingGlass
            size={17}
            className="absolute left-4 text-[#8696A0] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={mode === 'dms' ? 'Search direct messages...' : 'Search chats, groups, or files'}
            className="w-full h-11 rounded-full bg-[#202C33] pl-11 pr-4 text-[15px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none focus:ring-1 focus:ring-[#21C063]/60"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="px-4 pb-3 flex items-center gap-2 overflow-x-auto shrink-0">
        {filterOptions.map((opt) => {
          const active = filter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`h-8 px-3.5 rounded-full text-[13px] font-medium shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-[#103529] text-[#D9FDD3]'
                  : 'bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Chat List (pb-28 keeps bottom-right FAB completely clear of last row) */}
      <div className="flex-1 overflow-y-auto pb-28">
        {mode === 'dms' && (
          <button
            type="button"
            onClick={onOpenSelfDm}
            className="w-full h-[68px] px-3 flex items-center gap-3 hover:bg-[#202c33] transition text-left cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-[#005c4b] flex items-center justify-center text-[#e9edef] font-bold text-sm shrink-0">
              {currentUser.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0 h-full flex flex-col justify-center border-b border-[#222d34]/70">
              <div className="text-[15px] font-medium text-[#e9edef] truncate">
                You (Message Yourself)
              </div>
              <div className="text-[12.5px] text-[#8696a0] truncate">
                Save notes, links &amp; files privately
              </div>
            </div>
          </button>
        )}

        {useFlatMode ? (
          flatRows.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="text-sm text-[#8696a0]">
                {search ? `No results for "${search}"` : `No ${filter} chats yet.`}
              </p>
            </div>
          ) : (
            flatRows.map((row) => renderChatRow(row))
          )
        ) : showOrganized && totalVisibleItems === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm text-[#8696a0]">No chats available yet.</p>
            <button
              type="button"
              onClick={isAdmin ? onAdminCreate : onNewMessage}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00a884] text-[#111b21] text-xs font-bold cursor-pointer"
            >
              {isAdmin ? (
                <>
                  <Plus size={14} weight="bold" /> Create First Group
                </>
              ) : (
                <>
                  <NotePencil size={14} weight="bold" /> New Message
                </>
              )}
            </button>
          </div>
        ) : (
          <div>
            {/* 1. DIRECT MESSAGES (when All is active and DMs exist) */}
            {filter === 'all' && filteredDms.length > 0 && (
              <div>
                <SectionHeader
                  sectionKey="dms"
                  label="Direct Messages"
                  count={filteredDms.length}
                  hasUnread={filteredDms.some((r) => r.isUnread)}
                />
                {!collapsedSections.dms && filteredDms.map((row) => renderChatRow(row))}
              </div>
            )}

            {/* 2. UNIVERSAL */}
            {uniCount > 0 && (
              <div>
                <SectionHeader sectionKey="universal" label="Universal" count={uniCount} />
                {!collapsedSections.universal && (
                  <>
                    {uniFolders.map(renderFolderWithChildren)}
                    {uniGroups.map((row) => renderChatRow(row))}
                  </>
                )}
              </div>
            )}

            {/* 3. DEPARTMENT(S) */}
            {isAdmin ? (
              departments.length > 0 && (
                <div>
                  {(() => {
                    const deptItems = visibleGroups.filter((g) => g.scope === 'department');
                    if (deptItems.length === 0) return null;
                    return (
                      <>
                        <SectionHeader
                          sectionKey="departments"
                          label="Departments"
                          count={deptItems.length}
                        />
                        {!collapsedSections.departments &&
                          departments.map((dept) => {
                            const dGroups = visibleGroups.filter(
                              (g) =>
                                g.scope === 'department' &&
                                !g.parentId &&
                                g.visibility.departmentIds.includes(dept.id)
                            );
                            const dFolders = visibleFolders.filter(
                              (f) =>
                                f.scope === 'department' &&
                                !f.parentId &&
                                f.visibility.departmentIds.includes(dept.id)
                            );
                            if (dGroups.length === 0 && dFolders.length === 0) return null;
                            const dKey = `dept_${dept.id}`;
                            return (
                              <div key={dept.id}>
                                <button
                                  type="button"
                                  onClick={() => toggleSection(dKey)}
                                  className="w-full px-3.5 py-1.5 bg-[#152026] border-b border-[#222d34]/60 flex items-center justify-between text-xs font-semibold text-[#e9edef] cursor-pointer"
                                >
                                  <span className="flex items-center gap-1.5 truncate">
                                    {collapsedSections[dKey] ? (
                                      <CaretRight size={11} className="text-[#8696a0]" />
                                    ) : (
                                      <CaretDown size={11} className="text-[#8696a0]" />
                                    )}
                                    {dept.name}
                                  </span>
                                  <span className="text-[10px] text-[#8696a0] tabular-nums">
                                    {dGroups.length + dFolders.length}
                                  </span>
                                </button>
                                {!collapsedSections[dKey] &&
                                  DEPT_SUBSECTIONS.map(({ key, label }) => {
                                    const sFolders = dFolders.filter(
                                      (f) => (f.deptSection ?? 'general') === key
                                    );
                                    const sGroups = sortRows(
                                      dGroups
                                        .filter((g) => (g.deptSection ?? 'general') === key)
                                        .map((g) => groupRowMap.get(g.id)!)
                                        .filter(Boolean)
                                        .filter(matchesRowSearch)
                                    );
                                    if (sFolders.length === 0 && sGroups.length === 0) return null;
                                    return (
                                      <div key={key}>
                                        <SubHeader label={label} />
                                        {sFolders.map(renderFolderWithChildren)}
                                        {sGroups.map((r) => renderChatRow(r))}
                                      </div>
                                    );
                                  })}
                              </div>
                            );
                          })}
                      </>
                    );
                  })()}
                </div>
              )
            ) : (
              (() => {
                const sDeptFolders = visibleFolders.filter(
                  (f) => f.scope === 'department' && !f.parentId
                );
                const sDeptGroups = visibleGroups.filter(
                  (g) => g.scope === 'department' && !g.parentId
                );
                if (sDeptFolders.length === 0 && sDeptGroups.length === 0) return null;
                return (
                  <div>
                    <SectionHeader
                      sectionKey="dept_student"
                      label={`Department${studentDeptName ? ` · ${studentDeptName}` : ''}`}
                      count={sDeptFolders.length + sDeptGroups.length}
                    />
                    {!collapsedSections.dept_student &&
                      DEPT_SUBSECTIONS.map(({ key, label }) => {
                        const secFolders = sDeptFolders.filter(
                          (f) => (f.deptSection ?? 'general') === key
                        );
                        const secGroups = sortRows(
                          sDeptGroups
                            .filter((g) => (g.deptSection ?? 'general') === key)
                            .map((g) => groupRowMap.get(g.id)!)
                            .filter(Boolean)
                            .filter(matchesRowSearch)
                        );
                        if (secFolders.length === 0 && secGroups.length === 0) return null;
                        return (
                          <div key={key}>
                            <SubHeader label={label} />
                            {secFolders.map(renderFolderWithChildren)}
                            {secGroups.map((r) => renderChatRow(r))}
                          </div>
                        );
                      })}
                  </div>
                );
              })()
            )}

            {/* 4. HOSTELS */}
            {isAdmin ? (
              (() => {
                const allHostelGroups = visibleGroups.filter((g) => g.scope === 'hostel');
                const allHostelFolders = visibleFolders.filter((f) => f.scope === 'hostel');
                if (allHostelGroups.length === 0 && allHostelFolders.length === 0) return null;
                const dsFolders = allHostelFolders.filter(
                  (f) => !f.parentId && f.visibility.hostelTypes.includes('day_scholar')
                );
                const dsGroups = sortRows(
                  allHostelGroups
                    .filter((g) => !g.parentId && g.visibility.hostelTypes.includes('day_scholar'))
                    .map((g) => groupRowMap.get(g.id)!)
                    .filter(Boolean)
                    .filter(matchesRowSearch)
                );
                return (
                  <div>
                    <SectionHeader
                      sectionKey="hostels"
                      label="Hostels"
                      count={allHostelGroups.length + allHostelFolders.length}
                    />
                    {!collapsedSections.hostels && (
                      <>
                        {[...mensBlocks, ...womensBlocks].map((block) => {
                          const bFolders = allHostelFolders.filter(
                            (f) => !f.parentId && f.visibility.hostelBlockIds.includes(block.id)
                          );
                          const bGroups = sortRows(
                            allHostelGroups
                              .filter(
                                (g) =>
                                  !g.parentId && g.visibility.hostelBlockIds.includes(block.id)
                              )
                              .map((g) => groupRowMap.get(g.id)!)
                              .filter(Boolean)
                              .filter(matchesRowSearch)
                          );
                          if (bFolders.length === 0 && bGroups.length === 0) return null;
                          const bKey = `hblk_${block.id}`;
                          return (
                            <div key={block.id}>
                              <button
                                type="button"
                                onClick={() => toggleSection(bKey)}
                                className="w-full px-3.5 py-1.5 bg-[#152026] border-b border-[#222d34]/60 flex items-center justify-between text-xs font-semibold text-[#e9edef] cursor-pointer"
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  {collapsedSections[bKey] ? (
                                    <CaretRight size={11} className="text-[#8696a0]" />
                                  ) : (
                                    <CaretDown size={11} className="text-[#8696a0]" />
                                  )}
                                  {block.hostelType === 'mens' ? "Men's" : "Women's"} · {block.name}
                                </span>
                                <span className="text-[10px] text-[#8696a0] tabular-nums">
                                  {bFolders.length + bGroups.length}
                                </span>
                              </button>
                              {!collapsedSections[bKey] && (
                                <>
                                  {bFolders.map(renderFolderWithChildren)}
                                  {bGroups.map((r) => renderChatRow(r))}
                                </>
                              )}
                            </div>
                          );
                        })}

                        {(dsFolders.length > 0 || dsGroups.length > 0) && (
                          <div>
                            <SubHeader label="Day Scholars" />
                            {dsFolders.map(renderFolderWithChildren)}
                            {dsGroups.map((r) => renderChatRow(r))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()
            ) : (
              (() => {
                const hFolders = visibleFolders.filter((f) => f.scope === 'hostel' && !f.parentId);
                const hGroups = sortRows(
                  visibleGroups
                    .filter((g) => g.scope === 'hostel' && !g.parentId)
                    .map((g) => groupRowMap.get(g.id)!)
                    .filter(Boolean)
                    .filter(matchesRowSearch)
                );
                if (hFolders.length === 0 && hGroups.length === 0) return null;
                const hostelLabel =
                  currentUser.residence === 'day_scholar'
                    ? 'Day Scholars'
                    : studentBlock
                      ? `Hostels · ${studentBlock.hostelType === 'mens' ? "Men's" : "Women's"} ${studentBlock.name}`
                      : 'Hostels';
                return (
                  <div>
                    <SectionHeader
                      sectionKey="hostel_student"
                      label={hostelLabel}
                      count={hFolders.length + hGroups.length}
                    />
                    {!collapsedSections.hostel_student && (
                      <>
                        {hFolders.map(renderFolderWithChildren)}
                        {hGroups.map((r) => renderChatRow(r))}
                      </>
                    )}
                  </div>
                );
              })()
            )}
          </div>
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
