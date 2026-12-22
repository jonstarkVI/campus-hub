import { useMemo, useState } from 'react';
import {
  Archive,
  BellSlash,
  ChatCircleDots,
  DotsThreeVertical,
  LockKey,
  MagnifyingGlass,
  NotePencil,
  Prohibit,
  PushPin,
  Star,
  Trash,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import type { DirectMessageThread, Message, User } from '../types/campus';
import { formatRelativeTime } from '../utils/format';

type DmFilter = 'all' | 'unread' | 'favourites' | 'archived';

interface MessagesTabViewProps {
  currentUser: User;
  users: User[];
  dms: DirectMessageThread[];
  messagesByRoom: Record<string, Message[]>;
  blockedUserIds: string[];
  onOpenDm: (otherUserId: string) => void;
  onUpdateDmMeta: (dmId: string, patch: Partial<DirectMessageThread>) => void;
  onClearDm: (dmId: string) => void;
  onDeleteDm: (dmId: string) => void;
  onToggleBlock: (otherUserId: string) => void;
}

export function MessagesTabView({
  currentUser,
  users,
  dms,
  messagesByRoom,
  blockedUserIds,
  onOpenDm,
  onUpdateDmMeta,
  onClearDm,
  onDeleteDm,
  onToggleBlock,
}: MessagesTabViewProps) {
  const [filter, setFilter] = useState<DmFilter>('all');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [menuDm, setMenuDm] = useState<DirectMessageThread | null>(null);

  const myDms = useMemo(
    () =>
      dms
        .filter((d) => d.participantIds.includes(currentUser.id))
        .filter((d) => {
          if (filter === 'archived') return Boolean(d.archived);
          if (d.archived) return false;
          if (filter === 'unread') return Boolean(d.unread);
          if (filter === 'favourites') return Boolean(d.isFavourite);
          return true;
        })
        .sort((a, b) => {
          if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }),
    [dms, currentUser.id, filter]
  );

  const otherUsers = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return users
      .filter((u) => u.id !== currentUser.id)
      .filter(
        (u) =>
          !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
  }, [users, currentUser.id, pickerSearch]);

  function getPeer(dm: DirectMessageThread): User | undefined {
    const peerId =
      dm.participantIds[0] === currentUser.id ? dm.participantIds[1] : dm.participantIds[0];
    return users.find((u) => u.id === peerId);
  }

  return (
    <div className="space-y-4 pb-24 animate-slide-in-right">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ChatCircleDots size={20} weight="fill" className="text-emerald-400" />
            Messages
          </h2>
          <p className="text-[11px] text-zinc-400">1-on-1 DMs &amp; personal scratchpad</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPickerSearch('');
            setPickerOpen(true);
          }}
          className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <NotePencil size={15} weight="bold" />
          New Message
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(['all', 'unread', 'favourites', 'archived'] as DmFilter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-[34px] px-3 rounded-full text-xs font-semibold capitalize border shrink-0 transition cursor-pointer ${
              filter === f
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-[#12141B] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Message Yourself Scratchpad */}
      <button
        type="button"
        onClick={() => onOpenDm(currentUser.id)}
        className="w-full min-h-[64px] bento-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left hover:border-emerald-500/40 active:scale-[0.98] transition cursor-pointer"
      >
        <div className="h-10 w-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 font-bold text-sm shrink-0">
          {currentUser.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-white">You (Message Yourself)</div>
          <div className="text-[11px] text-zinc-400 truncate">
            Save notes, links, voice memos &amp; files privately
          </div>
        </div>
      </button>

      {/* DM List */}
      <div className="space-y-2">
        {myDms.length === 0 ? (
          <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-500 italic">
            No {filter === 'all' ? 'conversations' : filter} yet. Tap &ldquo;New Message&rdquo; to start a DM.
          </div>
        ) : (
          myDms.map((dm) => {
            const peer = getPeer(dm);
            const isSelf = peer?.id === currentUser.id;
            const label = isSelf ? 'You (Scratchpad)' : peer?.name ?? 'Unknown User';
            const msgs = messagesByRoom[dm.id] ?? [];
            const lastMsg = msgs[msgs.length - 1];
            const snippet = lastMsg
              ? lastMsg.deletedForEveryone
                ? 'This message was deleted'
                : lastMsg.text || (lastMsg.attachment ? `[${lastMsg.attachment.type}]` : '')
              : 'Tap to start chatting';
            const isBlocked = peer && blockedUserIds.includes(peer.id);

            return (
              <div
                key={dm.id}
                onClick={() => peer && onOpenDm(peer.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && peer) onOpenDm(peer.id);
                }}
                className="min-h-[64px] w-full bento-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left hover:border-white/[0.16] active:scale-[0.98] transition cursor-pointer"
              >
                <div className="h-10 w-10 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-zinc-200 font-bold text-sm shrink-0">
                  {label.slice(0, 1).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white truncate">{label}</span>
                    {dm.pinned && <PushPin size={12} weight="fill" className="text-emerald-400" />}
                    {dm.isFavourite && <Star size={12} weight="fill" className="text-amber-400" />}
                    {dm.muted && <BellSlash size={12} className="text-zinc-500" />}
                    {dm.lockPin && <LockKey size={12} className="text-violet-400" />}
                    {isBlocked && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                        Blocked
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate mt-0.5">{snippet}</div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] text-zinc-500 tabular-nums">
                    {formatRelativeTime(lastMsg?.createdAt ?? dm.updatedAt)}
                  </span>
                  <div className="flex items-center gap-1">
                    {dm.unread && (
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuDm(dm);
                      }}
                      className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <DotsThreeVertical size={16} weight="bold" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* New Message User Picker */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[82dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] overflow-hidden shadow-2xl animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">New Message</h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-4 py-2.5 border-b border-white/[0.06] relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-7 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="text"
                autoFocus
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search campus users..."
                className="w-full min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-9 pr-3 text-xs text-white focus:outline-none focus:border-emerald-500/60"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {otherUsers.length === 0 ? (
                <p className="text-xs text-zinc-500 italic text-center py-6">
                  No matching campus users found.
                </p>
              ) : (
                otherUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setPickerOpen(false);
                      onOpenDm(u.id);
                    }}
                    className="w-full min-h-[48px] px-3 py-2 rounded-xl hover:bg-white/[0.05] flex items-center gap-3 text-left cursor-pointer"
                  >
                    <UserCircle size={28} weight="fill" className="text-zinc-500 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                      <div className="text-[10px] text-zinc-400 truncate">{u.email}</div>
                    </div>
                    {u.role === 'admin' && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">
                        Admin
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* DM Row Actions Bottom Sheet */}
      {menuDm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setMenuDm(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-1 shadow-2xl animate-fade-slide-up text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const peer = getPeer(menuDm);
              const isBlocked = peer && blockedUserIds.includes(peer.id);
              return (
                <>
                  <div className="pb-2 mb-1 border-b border-white/[0.08] font-bold text-white flex items-center justify-between">
                    <span>{peer?.name ?? 'Conversation'}</span>
                    <button
                      type="button"
                      onClick={() => setMenuDm(null)}
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDmMeta(menuDm.id, { pinned: !menuDm.pinned });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <PushPin size={16} className="text-emerald-400" />
                    {menuDm.pinned ? 'Unpin Chat' : 'Pin Chat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDmMeta(menuDm.id, { isFavourite: !menuDm.isFavourite });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Star size={16} className="text-amber-400" />
                    {menuDm.isFavourite ? 'Remove Favourite' : 'Add to Favourites'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDmMeta(menuDm.id, { muted: !menuDm.muted });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <BellSlash size={16} className="text-zinc-400" />
                    {menuDm.muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDmMeta(menuDm.id, { unread: !menuDm.unread });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <ChatCircleDots size={16} className="text-teal-400" />
                    {menuDm.unread ? 'Mark as Read' : 'Mark Unread'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDmMeta(menuDm.id, { archived: !menuDm.archived });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Archive size={16} className="text-blue-400" />
                    {menuDm.archived ? 'Unarchive' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextPin = menuDm.lockPin ? null : window.prompt('Set 4-digit PIN to lock chat:')?.slice(0, 4) || null;
                      onUpdateDmMeta(menuDm.id, { lockPin: nextPin });
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LockKey size={16} className="text-violet-400" />
                    {menuDm.lockPin ? 'Unlock / Remove PIN' : 'Lock with 4-digit PIN'}
                  </button>
                  {peer && peer.id !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleBlock(peer.id);
                        setMenuDm(null);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/10 text-rose-300 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Prohibit size={16} />
                      {isBlocked ? 'Unblock User' : 'Block User'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClearDm(menuDm.id);
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-amber-500/10 text-amber-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Trash size={16} />
                    Clear Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteDm(menuDm.id);
                      setMenuDm(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/10 text-rose-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Trash size={16} />
                    Delete Chat
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
