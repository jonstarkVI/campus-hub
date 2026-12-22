import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChatCircleDots,
  Copy,
  Fire,
  Folder as FolderIcon,
  Folders,
  House,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  PushPin,
  PushPinSlash,
  ShieldCheck,
  Sparkle,
  Trash,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { AuthGate } from './components/AuthGate';
import { AdminSidebar, type ActiveAdminNav } from './components/AdminSidebar';
import { ManageGroupsView } from './components/ManageGroupsView';
import { AdminConsoleView } from './components/AdminConsoleView';
import {
  GuidedCreatorModal,
  type CreatorInitialPreset,
} from './components/GuidedCreatorModal';
import { VisibilitySimulatorSheet } from './components/VisibilitySimulatorSheet';
import { SearchSheet } from './components/SearchSheet';
import { ProfileMenuSheet } from './components/ProfileMenuSheet';
import { MessageAdminModal } from './components/MessageAdminModal';
import { WhySwitchModal } from './components/WhySwitchModal';
import { MobilePreviewOverlay } from './components/MobilePreviewOverlay';
import {
  StudentHomeView,
  type ActionItemTarget,
} from './components/StudentHomeView';
import { StudentSidebar } from './components/StudentSidebar';
import { ChatRoomView } from './components/ChatRoomView';
import { MessagesTabView } from './components/MessagesTabView';
import { PrivacySettingsModal } from './components/PrivacySettingsModal';
import {
  addDepartmentToState,
  addHostelBlockToState,
  clearCurrentUserOnly,
  clearRoomMessagesInState,
  createFolderInState,
  createGroupInState,
  deleteDepartmentFromState,
  deleteDmThreadInState,
  deleteFolderFromState,
  deleteGroupFromState,
  deleteHostelBlockFromState,
  deleteMessageInState,
  editMessageInState,
  flagMessageToModerationInState,
  getOrCreateDmThread,
  getPrivacyForUser,
  getRoomPrefs,
  loadStoreState,
  loginInState,
  markQueryReadInState,
  markViewOnceViewedInState,
  pinMessageInState,
  recordVisitInState,
  registerStudentInState,
  renameDepartmentInState,
  renameHostelBlockInState,
  replyToQueryInState,
  resetWorkspaceKeepingAdmins,
  rsvpEventInState,
  sendRichMessageInState,
  submitAdminQueryInState,
  toggleBlockUserInState,
  togglePinInState,
  toggleReactionInState,
  toggleStarInState,
  unbanUserInState,
  updateDmThreadMetaInState,
  updateFolderInState,
  updateGroupInState,
  updateJoinRequestInState,
  updateModerationItemInState,
  updatePrivacySettingsInState,
  updateRoomPrefsInState,
  votePollInState,
  type FolderUpsertPayload,
  type GroupUpsertPayload,
  type StudentSignupPayload,
} from './store/campusStore';
import type {
  CampusStoreState,
  Folder,
  Group,
  HostelType,
  Message,
  QuotedRef,
} from './types/campus';
import { canAccessFolder, canAccessGroup } from './utils/visibility';

type StudentRoute =
  | { type: 'home' }
  | { type: 'subjects'; section: 'core' | 'elective' }
  | { type: 'folder'; folderId: string }
  | { type: 'group'; groupId: string }
  | { type: 'dm'; dmId: string }
  | { type: 'pinned' }
  | { type: 'messages' };

export function App() {
  const [store, setStore] = useState<CampusStoreState>(() => loadStoreState());
  const [activeNav, setActiveNav] = useState<ActiveAdminNav | { type: 'dm'; dmId: string }>({
    type: 'manage',
  });
  const [studentRoute, setStudentRoute] = useState<StudentRoute>({ type: 'home' });

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorPreset, setCreatorPreset] = useState<CreatorInitialPreset | null>(null);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [messageAdminOpen, setMessageAdminOpen] = useState(false);
  const [messageAdminSubject, setMessageAdminSubject] = useState('');
  const [whySwitchOpen, setWhySwitchOpen] = useState(false);

  const [pendingQuoted, setPendingQuoted] = useState<QuotedRef | null>(null);
  const [actionItem, setActionItem] = useState<ActionItemTarget | null>(null);
  const [bouncingKey, setBouncingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);

  const user = store.currentUser;
  const isMobilePreviewIframe =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'mobile';

  // Live localStorage sync across tabs & Mobile Preview iframe
  useEffect(() => {
    function handleStorage() {
      setStore(loadStoreState());
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const visibleFolders = useMemo(
    () => (user ? store.folders.filter((f) => canAccessFolder(user, f, store.folders)) : []),
    [user, store.folders]
  );

  const visibleGroups = useMemo(
    () => (user ? store.groups.filter((g) => canAccessGroup(user, g, store.folders)) : []),
    [user, store.groups, store.folders]
  );

  const admins = useMemo(() => store.users.filter((u) => u.role === 'admin'), [store.users]);
  const unreadQueryCount = useMemo(
    () => store.queries.filter((q) => q.unread).length,
    [store.queries]
  );
  const unreadDmCount = useMemo(
    () =>
      user
        ? store.dms.filter((d) => d.participantIds.includes(user.id) && d.unread).length
        : 0,
    [store.dms, user]
  );

  const pinnedKeys = user ? store.pinsByUser[user.id] ?? [] : [];
  const recentKeys = user ? store.recentlyViewedByUser[user.id] ?? [] : [];
  const visitCounts = user ? store.visitCountsByUser[user.id] ?? {} : {};
  const privacy = user
    ? getPrivacyForUser(store, user.id)
    : { readReceipts: true, lastSeen: 'campus' as const, defaultDisappearingTimer: 'off' as const, blockedUserIds: [] };

  function showToast(message: string, undo?: () => void) {
    setToast({ message, undo });
  }

  function openCreator(preset?: CreatorInitialPreset) {
    setCreatorPreset(preset ?? null);
    setCreatorOpen(true);
  }

  function openMessageAdmin(subject = '') {
    setMessageAdminSubject(subject);
    setMessageAdminOpen(true);
  }

  function handleLogin(email: string, password: string): string | undefined {
    const res = loginInState(store, email, password);
    if (res.error) return res.error;
    setStore(res.state);
    setActiveNav({ type: 'manage' });
    setStudentRoute({ type: 'home' });
    return undefined;
  }

  function handleSignup(payload: StudentSignupPayload): string | undefined {
    const res = registerStudentInState(store, payload);
    if (res.error) return res.error;
    setStore(res.state);
    setStudentRoute({ type: 'home' });
    return undefined;
  }

  function handleSignOut() {
    setStore((prev) => clearCurrentUserOnly(prev));
    setStudentRoute({ type: 'home' });
    setProfileOpen(false);
  }

  function handleResetWorkspace() {
    const clean = resetWorkspaceKeepingAdmins();
    setStore(clean);
    setActiveNav({ type: 'manage' });
    setStudentRoute({ type: 'home' });
    showToast('Workspace reset to clean slate');
  }

  function handleTogglePin(targetKey: string, label: string) {
    if (!user) return;
    const res = togglePinInState(store, user.id, targetKey);
    setStore(res.state);
    setBouncingKey(targetKey);
    window.setTimeout(() => setBouncingKey((k) => (k === targetKey ? null : k)), 400);
    showToast(res.pinned ? `Pinned "${label}"` : `Unpinned "${label}"`, () => {
      setStore((prev) => togglePinInState(prev, user.id, targetKey).state);
    });
  }

  function handleOpenGroup(group: Group) {
    if (user) {
      setStore((prev) => recordVisitInState(prev, user.id, `group:${group.id}`));
    }
    if (user?.role === 'admin') {
      setActiveNav({ type: 'group', groupId: group.id });
    } else {
      setStudentRoute({ type: 'group', groupId: group.id });
    }
  }

  function handleOpenFolder(folder: Folder) {
    if (user) {
      setStore((prev) => recordVisitInState(prev, user.id, `folder:${folder.id}`));
    }
    if (user?.role === 'admin') {
      setActiveNav({ type: 'folder', folderId: folder.id });
    } else {
      setStudentRoute({ type: 'folder', folderId: folder.id });
    }
  }

  function handleOpenDmWithUser(otherUserId: string, quoted?: QuotedRef) {
    if (!user) return;
    const res = getOrCreateDmThread(store, user.id, otherUserId);
    setStore(res.state);
    if (quoted) setPendingQuoted(quoted);
    if (user.role === 'admin') {
      setActiveNav({ type: 'dm', dmId: res.thread.id });
    } else {
      setStudentRoute({ type: 'dm', dmId: res.thread.id });
    }
  }

  // Admin CRUD wrappers
  function handleAddDept(name: string) {
    const res = addDepartmentToState(store, name, user);
    if (!res.error) setStore(res.state);
    return res;
  }

  function handleRenameDept(id: string, name: string) {
    const res = renameDepartmentInState(store, id, name, user);
    if (!res.error) setStore(res.state);
    return res;
  }

  function handleDeleteDept(id: string) {
    setStore((prev) => deleteDepartmentFromState(prev, id, user));
  }

  function handleAddBlock(name: string, hostelType: HostelType) {
    const res = addHostelBlockToState(store, name, hostelType, user);
    if (!res.error) setStore(res.state);
    return res;
  }

  function handleRenameBlock(id: string, name: string) {
    const res = renameHostelBlockInState(store, id, name, user);
    if (!res.error) setStore(res.state);
    return res;
  }

  function handleDeleteBlock(id: string) {
    setStore((prev) => deleteHostelBlockFromState(prev, id, user));
  }

  function handleSubmitFolder(payload: FolderUpsertPayload, editId?: string): string | undefined {
    const res = editId
      ? updateFolderInState(store, editId, payload, user)
      : createFolderInState(store, payload, user);
    if (res.error) return res.error;
    setStore(res.state);
    return undefined;
  }

  function handleSubmitGroup(payload: GroupUpsertPayload, editId?: string): string | undefined {
    const res = editId
      ? updateGroupInState(store, editId, payload, user)
      : createGroupInState(store, payload, user);
    if (res.error) return res.error;
    setStore(res.state);
    return undefined;
  }

  function handleDeleteFolder(folderId: string, mode: 'move_out' | 'delete_children') {
    setStore((prev) => deleteFolderFromState(prev, folderId, mode, user));
    if (activeNav.type === 'folder' && activeNav.folderId === folderId) {
      setActiveNav({ type: 'manage' });
    }
  }

  function handleDeleteGroup(groupId: string) {
    setStore((prev) => deleteGroupFromState(prev, groupId, user));
    if (activeNav.type === 'group' && activeNav.groupId === groupId) {
      setActiveNav({ type: 'manage' });
    }
  }

  if (!user) {
    return (
      <AuthGate
        departments={store.departments}
        hostelBlocks={store.hostelBlocks}
        users={store.users}
        onLogin={handleLogin}
        onSignup={handleSignup}
      />
    );
  }

  // Shared Chat Room renderer for Groups & DMs
  function renderChatRoom(roomId: string, onBack: () => void) {
    const group = store.groups.find((g) => g.id === roomId);
    const dm = store.dms.find((d) => d.id === roomId);
    if (!group && !dm) {
      return (
        <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-400">
          Conversation not found.
        </div>
      );
    }

    const peerId = dm
      ? dm.participantIds[0] === user!.id
        ? dm.participantIds[1]
        : dm.participantIds[0]
      : undefined;
    const peer = peerId ? store.users.find((u) => u.id === peerId) : undefined;
    const title = group
      ? group.name
      : peer?.id === user!.id
        ? 'You (Message Yourself)'
        : peer?.name ?? 'Direct Message';

    const roomPrefs = getRoomPrefs(store, user!.id, roomId);

    return (
      <ChatRoomView
        roomId={roomId}
        title={title}
        subtitle={group ? group.description || `${group.kind ?? 'chat'} · online` : peer?.email}
        isGroup={Boolean(group)}
        group={group}
        dmThread={dm}
        currentUser={user!}
        allUsers={store.users}
        allGroups={visibleGroups}
        allDms={store.dms}
        messages={store.messagesByRoom[roomId] ?? []}
        roomPrefs={roomPrefs}
        blockedUserIds={privacy.blockedUserIds}
        readReceipts={privacy.readReceipts}
        initialQuoted={pendingQuoted}
        onClearInitialQuoted={() => setPendingQuoted(null)}
        onBack={onBack}
        onSendMessage={(payload) =>
          setStore((prev) => sendRichMessageInState(prev, roomId, user!, payload))
        }
        onToggleReaction={(messageId, emoji) =>
          setStore((prev) => toggleReactionInState(prev, roomId, messageId, emoji, user!.id))
        }
        onToggleStar={(messageId) =>
          setStore((prev) => toggleStarInState(prev, roomId, messageId, user!.id))
        }
        onPinMessage={(messageId, durationHours) =>
          setStore((prev) => pinMessageInState(prev, roomId, messageId, durationHours))
        }
        onEditMessage={(messageId, newText) =>
          setStore((prev) => editMessageInState(prev, roomId, messageId, newText))
        }
        onDeleteMessage={(messageId, mode) =>
          setStore((prev) => deleteMessageInState(prev, roomId, messageId, mode, user!))
        }
        onMarkViewOnce={(messageId) =>
          setStore((prev) => markViewOnceViewedInState(prev, roomId, messageId, user!.id))
        }
        onVotePoll={(messageId, optionId) =>
          setStore((prev) => votePollInState(prev, roomId, messageId, optionId, user!.id))
        }
        onRsvpEvent={(messageId, choice) =>
          setStore((prev) => rsvpEventInState(prev, roomId, messageId, user!.id, choice))
        }
        onFlagMessage={(messageId, reason) =>
          setStore((prev) => flagMessageToModerationInState(prev, roomId, messageId, reason, user!))
        }
        onForwardMessage={(targetRoomId, msg: Message) =>
          setStore((prev) =>
            sendRichMessageInState(prev, targetRoomId, user!, {
              text: msg.text,
              attachment: msg.attachment,
              forwarded: true,
            })
          )
        }
        onReplyPrivately={(senderId, quoted) => handleOpenDmWithUser(senderId, quoted)}
        onOpenDmWithUser={(otherId) => handleOpenDmWithUser(otherId)}
        onJumpToGroup={(gid) => {
          const target = visibleGroups.find((g) => g.id === gid);
          if (target) handleOpenGroup(target);
          else showToast('You no longer have access to that group');
        }}
        onToggleBlockUser={(otherId) => {
          const res = toggleBlockUserInState(store, user!.id, otherId);
          setStore(res.state);
          showToast(res.blocked ? 'User blocked' : 'User unblocked');
        }}
        onUpdateRoomPrefs={(patch) =>
          setStore((prev) => updateRoomPrefsInState(prev, user!.id, roomId, patch))
        }
        onClearRoom={() => setStore((prev) => clearRoomMessagesInState(prev, roomId))}
        onEditGroup={group ? () => openCreator({ editGroup: group }) : undefined}
        showToast={showToast}
      />
    );
  }

  // Shared overlays
  const sharedOverlays = (
    <>
      <SearchSheet
        open={searchOpen}
        folders={visibleFolders}
        groups={visibleGroups}
        onClose={() => setSearchOpen(false)}
        onSelectFolder={handleOpenFolder}
        onSelectGroup={handleOpenGroup}
        onMessageAdmin={openMessageAdmin}
      />

      <ProfileMenuSheet
        open={profileOpen}
        user={user}
        departments={store.departments}
        hostelBlocks={store.hostelBlocks}
        hideMobileView={isMobilePreviewIframe}
        onClose={() => setProfileOpen(false)}
        onManageGroups={() => setActiveNav({ type: 'manage' })}
        onAdminConsole={() => setActiveNav({ type: 'console' })}
        onMessageAdmin={() => openMessageAdmin()}
        onPrivacySettings={() => setPrivacyOpen(true)}
        onWhySwitch={() => setWhySwitchOpen(true)}
        onToggleMobileView={() => setMobilePreview(true)}
        onResetWorkspace={handleResetWorkspace}
        onSignOut={handleSignOut}
      />

      <PrivacySettingsModal
        open={privacyOpen}
        privacy={privacy}
        users={store.users}
        onClose={() => setPrivacyOpen(false)}
        onUpdate={(patch) => setStore((prev) => updatePrivacySettingsInState(prev, user.id, patch))}
        onUnblock={(targetId) =>
          setStore((prev) => toggleBlockUserInState(prev, user.id, targetId).state)
        }
      />

      <MessageAdminModal
        open={messageAdminOpen}
        initialSubject={messageAdminSubject}
        onClose={() => setMessageAdminOpen(false)}
        onSubmit={(subject, body) => {
          const res = submitAdminQueryInState(store, user, subject, body);
          if (res.error) return res.error;
          setStore(res.state);
          showToast('Query sent to admins');
          return undefined;
        }}
      />

      <WhySwitchModal open={whySwitchOpen} onClose={() => setWhySwitchOpen(false)} />

      <MobilePreviewOverlay
        open={mobilePreview && !isMobilePreviewIframe}
        onClose={() => setMobilePreview(false)}
      />

      {/* Item Action Bottom Sheet */}
      {actionItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setActionItem(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-2 shadow-2xl animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <span className="text-sm font-bold text-white truncate pr-2">{actionItem.name}</span>
              <button
                type="button"
                onClick={() => setActionItem(null)}
                className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                handleTogglePin(actionItem.key, actionItem.name);
                setActionItem(null);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl hover:bg-white/[0.06] text-xs font-semibold text-zinc-100 flex items-center gap-2.5 cursor-pointer"
            >
              {pinnedKeys.includes(actionItem.key) ? (
                <>
                  <PushPinSlash size={17} className="text-emerald-400" />
                  Unpin
                </>
              ) : (
                <>
                  <PushPin size={17} className="text-emerald-400" />
                  Pin
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(
                  `${window.location.origin}${window.location.pathname}#/${actionItem.kind}/${actionItem.id}`
                );
                showToast('Link copied');
                setActionItem(null);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl hover:bg-white/[0.06] text-xs font-semibold text-zinc-100 flex items-center gap-2.5 cursor-pointer"
            >
              <Copy size={17} className="text-zinc-400" />
              Copy link
            </button>
            {user.role === 'admin' && actionItem.folder && (
              <button
                type="button"
                onClick={() => {
                  const f = actionItem.folder!;
                  setActionItem(null);
                  openCreator({
                    entityType: 'group',
                    scope: f.scope,
                    parentId: f.id,
                    deptSection: f.deptSection,
                    departmentId: f.visibility.departmentIds[0],
                    hostelTypes: f.visibility.hostelTypes,
                    hostelBlockIds: f.visibility.hostelBlockIds,
                  });
                }}
                className="w-full min-h-[44px] px-3 rounded-xl hover:bg-emerald-500/10 text-xs font-semibold text-emerald-300 flex items-center gap-2.5 cursor-pointer"
              >
                <Plus size={17} weight="bold" />
                Add Group to Folder
              </button>
            )}
            {user.role === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const target = actionItem;
                    setActionItem(null);
                    openCreator(
                      target.folder ? { editFolder: target.folder } : { editGroup: target.group }
                    );
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl hover:bg-white/[0.06] text-xs font-semibold text-zinc-100 flex items-center gap-2.5 cursor-pointer"
                >
                  <PencilSimple size={17} className="text-blue-400" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = actionItem;
                    setActionItem(null);
                    if (target.folder) handleDeleteFolder(target.folder.id, 'move_out');
                    else if (target.group) handleDeleteGroup(target.group.id);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl hover:bg-rose-500/10 text-xs font-semibold text-rose-300 flex items-center gap-2.5 cursor-pointer"
                >
                  <Trash size={17} />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toast && (
        <div className="fixed left-4 bottom-20 md:bottom-6 z-50 max-w-[calc(100vw-6rem)] rounded-xl bg-zinc-900 border border-white/[0.12] px-3.5 py-2.5 shadow-2xl flex items-center gap-3 text-xs text-zinc-100 animate-fade-slide-up">
          <span className="truncate">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="font-bold text-emerald-400 hover:text-emerald-300 shrink-0 cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );

  // Admin Experience
  if (user.role === 'admin') {
    const insideAdminChat = activeNav.type === 'group' || activeNav.type === 'dm';
    const sidebarActiveNav: ActiveAdminNav =
      activeNav.type === 'dm' ? { type: 'manage' } : activeNav;

    return (
      <div className="min-h-[100dvh] bg-[#09090B] text-zinc-100 flex overflow-x-clip">
        {!isMobilePreviewIframe && (
          <AdminSidebar
            user={user}
            departments={store.departments}
            hostelBlocks={store.hostelBlocks}
            groups={store.groups}
            activeNav={sidebarActiveNav}
            unreadQueryCount={unreadQueryCount}
            onSelectNav={setActiveNav}
            onToggleMobilePreview={() => setMobilePreview(true)}
            onSignOut={handleSignOut}
          />
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          {!insideAdminChat && (
            <header className="md:hidden sticky top-0 z-30 glass-bar border-b px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-8 w-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Sparkle size={16} weight="fill" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">Campus Hub</div>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    className="text-[10px] text-emerald-400 truncate cursor-pointer"
                  >
                    {activeNav.type === 'manage'
                      ? 'Admin › Manage Groups'
                      : activeNav.type === 'console'
                        ? 'Admin › Console'
                        : 'Admin › Folder'}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="h-9 w-9 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                {user.name.slice(0, 1).toUpperCase()}
              </button>
            </header>
          )}

          <main className={`flex-1 ${insideAdminChat ? 'p-2 sm:p-4' : 'px-4 sm:px-6 py-5'} max-w-5xl w-full mx-auto`}>
            {activeNav.type === 'manage' && (
              <ManageGroupsView
                departments={store.departments}
                hostelBlocks={store.hostelBlocks}
                folders={store.folders}
                groups={store.groups}
                onAddDepartment={handleAddDept}
                onRenameDepartment={handleRenameDept}
                onDeleteDepartment={handleDeleteDept}
                onAddBlock={handleAddBlock}
                onRenameBlock={handleRenameBlock}
                onDeleteBlock={handleDeleteBlock}
                onOpenCreator={openCreator}
                onOpenSimulator={() => setSimulatorOpen(true)}
                onOpenFolder={handleOpenFolder}
                onOpenGroup={handleOpenGroup}
                onDeleteFolder={handleDeleteFolder}
                onDeleteGroup={handleDeleteGroup}
              />
            )}

            {activeNav.type === 'console' && (
              <AdminConsoleView
                queries={store.queries}
                moderationQueue={store.moderationQueue}
                bannedUsers={store.bannedUsers}
                joinRequests={store.joinRequests}
                admins={admins}
                auditLogs={store.auditLogs}
                onReplyQuery={(id, reply) =>
                  setStore((prev) => replyToQueryInState(prev, id, reply, user))
                }
                onMarkQueryRead={(id) =>
                  setStore((prev) => markQueryReadInState(prev, id))
                }
                onUpdateModeration={(id, status) =>
                  setStore((prev) => updateModerationItemInState(prev, id, status, user))
                }
                onUnbanUser={(banId) =>
                  setStore((prev) => unbanUserInState(prev, banId, user))
                }
                onUpdateJoinRequest={(reqId, status) =>
                  setStore((prev) => updateJoinRequestInState(prev, reqId, status, user))
                }
              />
            )}

            {activeNav.type === 'group' &&
              renderChatRoom(activeNav.groupId, () => setActiveNav({ type: 'manage' }))}

            {activeNav.type === 'dm' &&
              renderChatRoom(activeNav.dmId, () => setActiveNav({ type: 'manage' }))}

            {activeNav.type === 'folder' &&
              (() => {
                const folder = store.folders.find((f) => f.id === activeNav.folderId);
                if (!folder) {
                  return (
                    <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-400">
                      Folder not found.
                    </div>
                  );
                }
                const children = store.groups.filter((g) => g.parentId === folder.id);
                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setActiveNav({ type: 'manage' })}
                          className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-zinc-300 cursor-pointer"
                        >
                          <ArrowLeft size={16} />
                        </button>
                        <FolderIcon size={20} weight="fill" className="text-violet-400 shrink-0" />
                        <h1 className="text-lg font-bold text-white truncate">{folder.name}</h1>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openCreator({
                            entityType: 'group',
                            scope: folder.scope,
                            parentId: folder.id,
                            deptSection: folder.deptSection,
                            departmentId: folder.visibility.departmentIds[0],
                            hostelTypes: folder.visibility.hostelTypes,
                            hostelBlockIds: folder.visibility.hostelBlockIds,
                          })
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={14} weight="bold" /> Add Group
                      </button>
                    </div>
                    {children.length === 0 ? (
                      <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-500 italic">
                        No groups inside this folder yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {children.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleOpenGroup(g)}
                            className="w-full bento-card rounded-xl px-4 py-3 flex items-center gap-3 text-left hover:border-emerald-500/40 cursor-pointer"
                          >
                            <UsersThree size={18} className="text-emerald-400" />
                            <span className="text-sm font-semibold text-white">{g.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
          </main>

          {!insideAdminChat && (
            <nav className="md:hidden sticky bottom-0 z-30 glass-bar border-t px-2 py-1.5 grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => setActiveNav({ type: 'manage' })}
                className={`min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeNav.type === 'manage' ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              >
                <House size={18} weight={activeNav.type === 'manage' ? 'fill' : 'regular'} />
                Home
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 text-zinc-400 cursor-pointer"
              >
                <MagnifyingGlass size={18} />
                Search
              </button>
              <button
                type="button"
                onClick={() => setActiveNav({ type: 'manage' })}
                className={`min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeNav.type === 'manage' ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              >
                <Folders size={18} weight={activeNav.type === 'manage' ? 'fill' : 'regular'} />
                Admin
              </button>
              <button
                type="button"
                onClick={() => setActiveNav({ type: 'console' })}
                className={`relative min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeNav.type === 'console' ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              >
                <ShieldCheck size={18} weight={activeNav.type === 'console' ? 'fill' : 'regular'} />
                Console
                {unreadQueryCount > 0 && (
                  <span className="absolute top-1.5 right-3 h-4 min-w-[16px] px-1 rounded-full bg-emerald-500 text-zinc-950 text-[9px] font-bold flex items-center justify-center">
                    {unreadQueryCount}
                  </span>
                )}
              </button>
            </nav>
          )}
        </div>

        {!insideAdminChat && (
          <button
            type="button"
            onClick={() => openCreator({ entityType: 'group' })}
            className="fixed right-4 bottom-20 md:bottom-6 z-40 h-13 w-13 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-zinc-950 shadow-xl shadow-emerald-500/20 flex items-center justify-center transition cursor-pointer"
            title="Create Group or Folder"
          >
            <Plus size={24} weight="bold" />
          </button>
        )}

        <GuidedCreatorModal
          open={creatorOpen}
          preset={creatorPreset}
          departments={store.departments}
          hostelBlocks={store.hostelBlocks}
          folders={store.folders}
          users={store.users}
          onClose={() => setCreatorOpen(false)}
          onQuickAddDept={handleAddDept}
          onQuickAddBlock={handleAddBlock}
          onSubmitFolder={handleSubmitFolder}
          onSubmitGroup={handleSubmitGroup}
        />

        <VisibilitySimulatorSheet
          open={simulatorOpen}
          departments={store.departments}
          hostelBlocks={store.hostelBlocks}
          folders={store.folders}
          groups={store.groups}
          users={store.users}
          onClose={() => setSimulatorOpen(false)}
        />

        {sharedOverlays}
      </div>
    );
  }

  // Student Experience
  const insideStudentChat = studentRoute.type === 'group' || studentRoute.type === 'dm';
  const studentHeaderTitle =
    studentRoute.type === 'home'
      ? 'Campus Hub'
      : studentRoute.type === 'subjects'
        ? studentRoute.section === 'core'
          ? 'Core Subjects'
          : 'Elective Subjects'
        : studentRoute.type === 'folder'
          ? visibleFolders.find((f) => f.id === studentRoute.folderId)?.name ?? 'Folder'
          : studentRoute.type === 'pinned'
            ? 'Pinned'
            : studentRoute.type === 'messages'
              ? 'Messages'
              : 'Chat';

  const studentPathLabel =
    studentRoute.type === 'subjects'
      ? `Subjects › ${studentRoute.section === 'core' ? 'Core Subjects' : 'Elective Subjects'}`
      : studentRoute.type === 'folder'
        ? 'Home › Folder'
        : studentRoute.type === 'pinned'
          ? 'Home › Pinned'
          : studentRoute.type === 'messages'
            ? 'Home › Messages'
            : 'Campus Hub › Home';

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-zinc-100 flex overflow-x-clip">
      {!isMobilePreviewIframe && (
        <StudentSidebar
          user={user}
          visibleFolders={visibleFolders}
          visibleGroups={visibleGroups}
          pinnedKeys={pinnedKeys}
          visitCounts={visitCounts}
          activeGroupId={studentRoute.type === 'group' ? studentRoute.groupId : null}
          activeSubjectSection={studentRoute.type === 'subjects' ? studentRoute.section : null}
          onGoHome={() => setStudentRoute({ type: 'home' })}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenGroup={handleOpenGroup}
          onOpenFolder={handleOpenFolder}
          onOpenSubjects={(section) => setStudentRoute({ type: 'subjects', section })}
          onOpenProfile={() => setProfileOpen(true)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {!insideStudentChat && (
          <header className="sticky top-0 z-30 glass-bar border-b px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {studentRoute.type !== 'home' && (
                <button
                  type="button"
                  onClick={() => setStudentRoute({ type: 'home' })}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 shrink-0 cursor-pointer"
                >
                  <ArrowLeft size={16} />
                </button>
              )}
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-white line-clamp-2 leading-tight">
                  {studentHeaderTitle}
                </h1>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="text-[10px] text-zinc-400 hover:text-emerald-300 truncate cursor-pointer text-left"
                >
                  {studentPathLabel} ▾
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="h-9 w-9 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Open profile menu"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </button>
          </header>
        )}

        <main className={`flex-1 mx-auto w-full max-w-3xl ${insideStudentChat ? 'p-2 sm:p-4' : 'px-4 py-4'}`}>
          {studentRoute.type === 'home' && (
            <StudentHomeView
              user={user}
              departments={store.departments}
              hostelBlocks={store.hostelBlocks}
              visibleFolders={visibleFolders}
              visibleGroups={visibleGroups}
              messagesByRoom={store.messagesByRoom}
              pinnedKeys={pinnedKeys}
              recentKeys={recentKeys}
              bouncingKey={bouncingKey}
              onOpenGroup={handleOpenGroup}
              onOpenFolder={handleOpenFolder}
              onOpenSubjects={(section) => setStudentRoute({ type: 'subjects', section })}
              onOpenActionMenu={setActionItem}
              onMessageAdmin={() => openMessageAdmin()}
            />
          )}

          {studentRoute.type === 'subjects' && (
            <div className="space-y-2 pb-24 animate-slide-in-right">
              {(() => {
                const subFolders = visibleFolders.filter(
                  (f) => f.scope === 'department' && f.deptSection === studentRoute.section
                );
                const subGroups = visibleGroups.filter(
                  (g) => g.scope === 'department' && g.deptSection === studentRoute.section
                );
                if (subFolders.length === 0 && subGroups.length === 0) {
                  return (
                    <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-500 italic">
                      No {studentRoute.section} subjects yet.
                    </div>
                  );
                }
                return (
                  <>
                    {subFolders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleOpenFolder(f)}
                        className="w-full min-h-[64px] bento-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left active:scale-[0.97] transition cursor-pointer"
                      >
                        <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400">
                          <FolderIcon size={20} weight="fill" />
                        </div>
                        <span className="text-sm font-semibold text-white line-clamp-2">
                          {f.name}
                        </span>
                      </button>
                    ))}
                    {subGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleOpenGroup(g)}
                        className="w-full min-h-[64px] bento-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left active:scale-[0.97] transition cursor-pointer"
                      >
                        <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400">
                          <UsersThree size={20} weight="fill" />
                        </div>
                        <span className="text-sm font-semibold text-white line-clamp-2">
                          {g.name}
                        </span>
                      </button>
                    ))}
                  </>
                );
              })()}
            </div>
          )}

          {studentRoute.type === 'folder' && (
            <div className="space-y-2 pb-24 animate-slide-in-right">
              {(() => {
                const childGroups = visibleGroups.filter(
                  (g) => g.parentId === studentRoute.folderId
                );
                if (childGroups.length === 0) {
                  return (
                    <div className="bento-card rounded-2xl p-6 text-center text-xs text-zinc-500 italic">
                      This folder is empty.
                    </div>
                  );
                }
                return childGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleOpenGroup(g)}
                    className="w-full min-h-[64px] bento-card rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left active:scale-[0.97] transition cursor-pointer"
                  >
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <UsersThree size={20} weight="fill" />
                    </div>
                    <span className="text-sm font-semibold text-white line-clamp-2">{g.name}</span>
                  </button>
                ));
              })()}
            </div>
          )}

          {studentRoute.type === 'pinned' && (
            <div className="space-y-5 pb-24 animate-slide-in-right">
              <section className="space-y-2">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <PushPin size={13} weight="fill" className="text-emerald-400" />
                  Pinned
                </h2>
                {pinnedKeys.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic">
                    Pin any folder or group from its &ldquo;...&rdquo; menu or by long-pressing.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pinnedKeys.map((k) => {
                      const g = k.startsWith('group:')
                        ? visibleGroups.find((x) => x.id === k.slice(6))
                        : undefined;
                      const f = k.startsWith('folder:')
                        ? visibleFolders.find((x) => x.id === k.slice(7))
                        : undefined;
                      if (!g && !f) return null;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => (g ? handleOpenGroup(g) : f && handleOpenFolder(f))}
                          className="w-full min-h-[56px] bento-card rounded-xl px-3.5 py-2 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <PushPin size={16} weight="fill" className="text-emerald-400" />
                          <span className="text-sm font-semibold text-white truncate">
                            {g?.name ?? f!.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="space-y-2">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Fire size={13} className="text-amber-400" />
                  Most Visited
                </h2>
                {Object.keys(visitCounts).length === 0 ? (
                  <p className="text-xs text-zinc-500 italic">No visits recorded yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {Object.entries(visitCounts)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 6)
                      .map(([k, count]) => {
                        const g = k.startsWith('group:')
                          ? visibleGroups.find((x) => x.id === k.slice(6))
                          : undefined;
                        const f = k.startsWith('folder:')
                          ? visibleFolders.find((x) => x.id === k.slice(7))
                          : undefined;
                        if (!g && !f) return null;
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => (g ? handleOpenGroup(g) : f && handleOpenFolder(f))}
                            className="w-full min-h-[48px] rounded-xl bg-white/[0.03] border border-white/[0.06] px-3.5 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-200 font-medium truncate">
                              {g?.name ?? f!.name}
                            </span>
                            <span className="text-zinc-500 tabular-nums">{count}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </section>
            </div>
          )}

          {studentRoute.type === 'messages' && (
            <MessagesTabView
              currentUser={user}
              users={store.users}
              dms={store.dms}
              messagesByRoom={store.messagesByRoom}
              blockedUserIds={privacy.blockedUserIds}
              onOpenDm={(otherId) => handleOpenDmWithUser(otherId)}
              onUpdateDmMeta={(dmId, patch) =>
                setStore((prev) => updateDmThreadMetaInState(prev, dmId, patch))
              }
              onClearDm={(dmId) => setStore((prev) => clearRoomMessagesInState(prev, dmId))}
              onDeleteDm={(dmId) => setStore((prev) => deleteDmThreadInState(prev, dmId))}
              onToggleBlock={(otherId) =>
                setStore((prev) => toggleBlockUserInState(prev, user.id, otherId).state)
              }
            />
          )}

          {studentRoute.type === 'group' &&
            renderChatRoom(studentRoute.groupId, () => setStudentRoute({ type: 'home' }))}

          {studentRoute.type === 'dm' &&
            renderChatRoom(studentRoute.dmId, () => setStudentRoute({ type: 'messages' }))}
        </main>

        {!insideStudentChat && (
          <nav className="md:hidden sticky bottom-0 z-30 glass-bar border-t px-2 py-1.5 grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => setStudentRoute({ type: 'home' })}
              className={`min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                studentRoute.type === 'home' ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              <House size={18} weight={studentRoute.type === 'home' ? 'fill' : 'regular'} />
              Home
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 text-zinc-400 cursor-pointer"
            >
              <MagnifyingGlass size={18} />
              Search
            </button>
            <button
              type="button"
              onClick={() => setStudentRoute({ type: 'pinned' })}
              className={`min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                studentRoute.type === 'pinned' ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              <PushPin size={18} weight={studentRoute.type === 'pinned' ? 'fill' : 'regular'} />
              Pinned
            </button>
            <button
              type="button"
              onClick={() => setStudentRoute({ type: 'messages' })}
              className={`relative min-h-[46px] rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                studentRoute.type === 'messages' ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              <ChatCircleDots
                size={18}
                weight={studentRoute.type === 'messages' ? 'fill' : 'regular'}
              />
              Messages
              {unreadDmCount > 0 && (
                <span className="absolute top-1.5 right-3 h-4 min-w-[16px] px-1 rounded-full bg-emerald-500 text-zinc-950 text-[9px] font-bold flex items-center justify-center">
                  {unreadDmCount}
                </span>
              )}
            </button>
          </nav>
        )}
      </div>

      {sharedOverlays}
    </div>
  );
}

export default App;
