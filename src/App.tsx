import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChatCircleText,
  ChatsCircle,
  Copy,
  DotsThreeVertical,
  EnvelopeSimple,
  Folder as FolderIcon,
  MagnifyingGlass,
  NotePencil,
  PencilSimple,
  Plus,
  PushPin,
  PushPinSlash,
  ShieldCheck,
  Sparkle,
  Trash,
  UserCircle,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { AuthGate } from './components/AuthGate';
import { IconRail, type ShellSection } from './components/IconRail';
import { ChatListPane } from './components/ChatListPane';
import { SpacesPane } from './components/SpacesPane';
import { AdminSpacesBentoView } from './components/AdminSpacesBentoView';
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
import { ChatRoomView } from './components/ChatRoomView';
import { PrivacySettingsModal } from './components/PrivacySettingsModal';
import type { ActionItemTarget } from './components/StudentHomeView';
import {
  addDepartmentToState,
  addHostelBlockToState,
  clearCurrentUserOnly,
  clearRoomMessagesInState,
  createFolderInState,
  createGroupInState,
  deleteDepartmentFromState,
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
  DirectMessageThread,
  Folder,
  Group,
  HostelType,
  Message,
  QuotedRef,
} from './types/campus';
import { canAccessFolder, canAccessGroup } from './utils/visibility';

type MainPaneView =
  | { type: 'empty' }
  | { type: 'group'; groupId: string }
  | { type: 'dm'; dmId: string }
  | { type: 'folder'; folderId: string }
  | { type: 'subjects'; section: 'core' | 'elective' }
  | { type: 'manage' }
  | { type: 'console' };

export function App() {
  const [store, setStore] = useState<CampusStoreState>(() => loadStoreState());
  const [shellTab, setShellTab] = useState<ShellSection>('chats');
  const [mobileAdminTab, setMobileAdminTab] = useState<'manage' | 'console'>('manage');
  const [mainView, setMainView] = useState<MainPaneView>({ type: 'empty' });
  const [mobilePaneOpen, setMobilePaneOpen] = useState(false);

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

  const [newDmOpen, setNewDmOpen] = useState(false);
  const [newDmSearch, setNewDmSearch] = useState('');

  const [pendingQuoted, setPendingQuoted] = useState<QuotedRef | null>(null);
  const [actionItem, setActionItem] = useState<ActionItemTarget | null>(null);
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
  const privacy = user
    ? getPrivacyForUser(store, user.id)
    : {
        readReceipts: true,
        lastSeen: 'campus' as const,
        defaultDisappearingTimer: 'off' as const,
        blockedUserIds: [],
      };

  const activeRoomId =
    mainView.type === 'group'
      ? mainView.groupId
      : mainView.type === 'dm'
        ? mainView.dmId
        : null;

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

  function handleSelectShellSection(section: ShellSection) {
    setShellTab(section);
    if (section === 'manage') {
      setMobileAdminTab('manage');
      setMainView({ type: 'manage' });
      setMobilePaneOpen(false);
    } else if (section === 'console') {
      setMobileAdminTab('console');
      setMainView({ type: 'console' });
      setMobilePaneOpen(false);
    } else {
      if (mainView.type === 'manage' || mainView.type === 'console') {
        setMainView({ type: 'empty' });
      }
      setMobilePaneOpen(false);
    }
  }

  function handleLogin(email: string, password: string): string | undefined {
    const res = loginInState(store, email, password);
    if (res.error) return res.error;
    setStore(res.state);
    setShellTab('chats');
    setMainView({ type: 'empty' });
    setMobilePaneOpen(false);
    return undefined;
  }

  function handleSignup(payload: StudentSignupPayload): string | undefined {
    const res = registerStudentInState(store, payload);
    if (res.error) return res.error;
    setStore(res.state);
    setShellTab('chats');
    setMainView({ type: 'empty' });
    setMobilePaneOpen(false);
    return undefined;
  }

  function handleSignOut() {
    setStore((prev) => clearCurrentUserOnly(prev));
    setMainView({ type: 'empty' });
    setMobilePaneOpen(false);
    setProfileOpen(false);
  }

  function handleResetWorkspace() {
    const clean = resetWorkspaceKeepingAdmins();
    setStore(clean);
    setMainView({ type: 'empty' });
    setMobilePaneOpen(false);
    showToast('Demo data reset to default');
  }

  function handleTogglePin(targetKey: string, label: string) {
    if (!user) return;
    const res = togglePinInState(store, user.id, targetKey);
    setStore(res.state);
    showToast(res.pinned ? `Pinned "${label}"` : `Unpinned "${label}"`, () => {
      setStore((prev) => togglePinInState(prev, user.id, targetKey).state);
    });
  }

  function handleOpenGroup(group: Group) {
    if (user) {
      setStore((prev) => recordVisitInState(prev, user.id, `group:${group.id}`));
    }
    setMainView({ type: 'group', groupId: group.id });
    setMobilePaneOpen(true);
  }

  function handleOpenFolder(folder: Folder) {
    if (user) {
      setStore((prev) => recordVisitInState(prev, user.id, `folder:${folder.id}`));
    }
    setMainView({ type: 'folder', folderId: folder.id });
    setMobilePaneOpen(true);
  }

  function handleOpenDm(dm: DirectMessageThread) {
    setMainView({ type: 'dm', dmId: dm.id });
    setMobilePaneOpen(true);
  }

  function handleOpenDmWithUser(otherUserId: string, quoted?: QuotedRef) {
    if (!user) return;
    const res = getOrCreateDmThread(store, user.id, otherUserId);
    setStore(res.state);
    if (quoted) setPendingQuoted(quoted);
    setMainView({ type: 'dm', dmId: res.thread.id });
    setMobilePaneOpen(true);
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
    if (mainView.type === 'folder' && mainView.folderId === folderId) {
      setMainView({ type: 'manage' });
    }
  }

  function handleDeleteGroup(groupId: string) {
    setStore((prev) => deleteGroupFromState(prev, groupId, user));
    if (mainView.type === 'group' && mainView.groupId === groupId) {
      setMainView({ type: 'empty' });
      setMobilePaneOpen(false);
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

  const isAdmin = user.role === 'admin';
  const insideMobileChat =
    mobilePaneOpen && (mainView.type === 'group' || mainView.type === 'dm');

  // Render active ChatRoomView (Group or DM)
  function renderChatRoom(roomId: string) {
    const group = store.groups.find((g) => g.id === roomId);
    const dm = store.dms.find((d) => d.id === roomId);
    if (!group && !dm) return null;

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
        onBack={() => {
          setMobilePaneOpen(false);
        }}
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

  // Right / Main Pane Content
  function renderMainPane() {
    if (mainView.type === 'group') {
      return renderChatRoom(mainView.groupId);
    }
    if (mainView.type === 'dm') {
      return renderChatRoom(mainView.dmId);
    }
    if (mainView.type === 'empty' && isAdmin && shellTab === 'spaces') {
      return (
        <AdminSpacesBentoView
          departments={store.departments}
          hostelBlocks={store.hostelBlocks}
          folders={store.folders}
          groups={store.groups}
          onOpenGroup={handleOpenGroup}
          onOpenFolder={handleOpenFolder}
          onOpenCreator={openCreator}
        />
      );
    }
    if (mainView.type === 'manage' && isAdmin) {
      return (
        <div className="h-full overflow-y-auto px-4 sm:px-6 py-5 bg-[#111b21]">
          <div className="max-w-5xl mx-auto">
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
          </div>
        </div>
      );
    }
    if (mainView.type === 'console' && isAdmin) {
      return (
        <div className="h-full overflow-y-auto px-4 sm:px-6 py-5 bg-[#111b21]">
          <div className="max-w-5xl mx-auto">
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
          </div>
        </div>
      );
    }
    if (mainView.type === 'folder') {
      const folder = store.folders.find((f) => f.id === mainView.folderId);
      const children = visibleGroups.filter((g) => g.parentId === mainView.folderId);
      return (
        <div className="h-full overflow-y-auto bg-[#0b141a] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobilePaneOpen(false)}
                className="md:hidden p-2 rounded-full bg-[#202c33] text-[#e9edef] cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <FolderIcon size={22} weight="fill" className="text-[#00a884] shrink-0" />
              <h2 className="text-lg font-bold text-[#e9edef] truncate">
                {folder?.name ?? 'Folder'}
              </h2>
            </div>
            {isAdmin && folder && (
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
                className="min-h-[38px] px-3 rounded-full bg-[#00a884] text-[#111b21] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} weight="bold" /> Add Group
              </button>
            )}
          </div>
          {children.length === 0 ? (
            <div className="rounded-xl bg-[#202c33] border border-[#222d34] p-8 text-center text-sm text-[#8696a0]">
              No groups inside this folder yet.
            </div>
          ) : (
            <div className="space-y-2">
              {children.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleOpenGroup(g)}
                  className="w-full rounded-xl bg-[#202c33] hover:bg-[#2a3942] border border-[#222d34] px-4 py-3 flex items-center gap-3 text-left transition cursor-pointer"
                >
                  <UsersThree size={20} weight="fill" className="text-[#00a884]" />
                  <span className="text-sm font-semibold text-[#e9edef]">{g.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }
    if (mainView.type === 'subjects') {
      const subGroups = visibleGroups.filter(
        (g) => g.scope === 'department' && g.deptSection === mainView.section
      );
      const subFolders = visibleFolders.filter(
        (f) => f.scope === 'department' && f.deptSection === mainView.section
      );
      return (
        <div className="h-full overflow-y-auto bg-[#0b141a] p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobilePaneOpen(false)}
              className="md:hidden p-2 rounded-full bg-[#202c33] text-[#e9edef] cursor-pointer"
            >
              <ArrowLeft size={16} />
            </button>
            <h2 className="text-lg font-bold text-[#e9edef] capitalize">
              {mainView.section} Subjects
            </h2>
          </div>
          {subFolders.length === 0 && subGroups.length === 0 ? (
            <div className="rounded-xl bg-[#202c33] border border-[#222d34] p-8 text-center text-sm text-[#8696a0]">
              No {mainView.section} subjects yet.
            </div>
          ) : (
            <div className="space-y-2">
              {subFolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleOpenFolder(f)}
                  className="w-full rounded-xl bg-[#202c33] hover:bg-[#2a3942] border border-[#222d34] px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <FolderIcon size={20} weight="fill" className="text-[#00a884]" />
                  <span className="text-sm font-semibold text-[#e9edef]">{f.name}</span>
                </button>
              ))}
              {subGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleOpenGroup(g)}
                  className="w-full rounded-xl bg-[#202c33] hover:bg-[#2a3942] border border-[#222d34] px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <UsersThree size={20} weight="fill" className="text-[#00a884]" />
                  <span className="text-sm font-semibold text-[#e9edef]">{g.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Empty Welcome State (WhatsApp Web style)
    return (
      <div className="h-full wa-doodle-bg flex flex-col items-center justify-center p-8 text-center border-b-[6px] border-[#00a884]">
        <div className="h-20 w-20 rounded-full bg-[#202c33] border border-[#222d34] flex items-center justify-center text-[#00a884] mb-5 shadow-lg">
          <Sparkle size={38} weight="fill" />
        </div>
        <h2 className="text-2xl font-light text-[#e9edef] tracking-tight">Campus Hub</h2>
        <p className="text-sm text-[#8696a0] max-w-md mt-2">
          Select a group or direct message from the left to start chatting with your verified campus community.
        </p>
        {visibleGroups.length === 0 && (
          <div className="mt-6">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => openCreator({ entityType: 'group' })}
                className="px-5 py-2.5 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} weight="bold" />
                Create First Group
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openMessageAdmin()}
                className="px-5 py-2.5 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <EnvelopeSimple size={16} weight="fill" />
                Message Admin
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Middle pane content (Desktop split & Mobile list screens)
  function renderMiddleList() {
    if (shellTab === 'spaces') {
      if (isAdmin) {
        return (
          <AdminSpacesBentoView
            departments={store.departments}
            hostelBlocks={store.hostelBlocks}
            folders={store.folders}
            groups={store.groups}
            onOpenGroup={handleOpenGroup}
            onOpenFolder={handleOpenFolder}
            onOpenCreator={openCreator}
          />
        );
      }
      return (
        <SpacesPane
          user={user!}
          departments={store.departments}
          hostelBlocks={store.hostelBlocks}
          visibleFolders={visibleFolders}
          visibleGroups={visibleGroups}
          activeRoomId={activeRoomId}
          onSelectGroup={handleOpenGroup}
          onSelectFolder={handleOpenFolder}
          onOpenSubjects={(section) => {
            setMainView({ type: 'subjects', section });
            setMobilePaneOpen(true);
          }}
          onAdminCreate={() => openCreator({ entityType: 'group' })}
        />
      );
    }

    if (shellTab === 'dms') {
      return (
        <ChatListPane
          mode="dms"
          currentUser={user!}
          users={store.users}
          departments={store.departments}
          hostelBlocks={store.hostelBlocks}
          visibleFolders={visibleFolders}
          visibleGroups={visibleGroups}
          dms={store.dms}
          messagesByRoom={store.messagesByRoom}
          roomPrefsByRoom={store.roomPrefsByUser?.[user!.id]}
          pinnedKeys={pinnedKeys}
          activeRoomId={activeRoomId}
          readReceipts={privacy.readReceipts}
          onSelectGroup={handleOpenGroup}
          onSelectDm={handleOpenDm}
          onOpenSelfDm={() => handleOpenDmWithUser(user!.id)}
          onNewMessage={() => {
            setNewDmSearch('');
            setNewDmOpen(true);
          }}
          onAdminCreate={() => openCreator({ entityType: 'group' })}
          onTogglePinRow={(row) => {
            if (row.dm) {
              setStore((prev) =>
                updateDmThreadMetaInState(prev, row.dm!.id, { pinned: !row.isPinned })
              );
            } else {
              handleTogglePin(`group:${row.roomId}`, row.title);
            }
          }}
          onToggleMuteDm={(dmId, currentMuted) =>
            setStore((prev) => updateDmThreadMetaInState(prev, dmId, { muted: !currentMuted }))
          }
          onToggleUnreadDm={(dmId, currentUnread) =>
            setStore((prev) => updateDmThreadMetaInState(prev, dmId, { unread: !currentUnread }))
          }
          onCopyLinkRow={(row) => {
            navigator.clipboard?.writeText(
              `${window.location.origin}${window.location.pathname}#/${row.kind}/${row.roomId}`
            );
            showToast('Link copied');
          }}
          onEditGroup={(g) => openCreator({ editGroup: g })}
          onDeleteGroup={handleDeleteGroup}
        />
      );
    }

    return (
      <ChatListPane
        mode="chats"
        currentUser={user!}
        users={store.users}
        departments={store.departments}
        hostelBlocks={store.hostelBlocks}
        visibleFolders={visibleFolders}
        visibleGroups={visibleGroups}
        dms={store.dms}
        messagesByRoom={store.messagesByRoom}
        roomPrefsByRoom={store.roomPrefsByUser?.[user!.id]}
        pinnedKeys={pinnedKeys}
        activeRoomId={activeRoomId}
        readReceipts={privacy.readReceipts}
        onSelectGroup={handleOpenGroup}
        onSelectDm={handleOpenDm}
        onOpenSelfDm={() => handleOpenDmWithUser(user!.id)}
        onNewMessage={() => {
          setNewDmSearch('');
          setNewDmOpen(true);
        }}
        onAdminCreate={() => openCreator({ entityType: 'group' })}
        onTogglePinRow={(row) => {
          if (row.dm) {
            setStore((prev) =>
              updateDmThreadMetaInState(prev, row.dm!.id, { pinned: !row.isPinned })
            );
          } else {
            handleTogglePin(`group:${row.roomId}`, row.title);
          }
        }}
        onToggleMuteDm={(dmId, currentMuted) =>
          setStore((prev) => updateDmThreadMetaInState(prev, dmId, { muted: !currentMuted }))
        }
        onToggleUnreadDm={(dmId, currentUnread) =>
          setStore((prev) => updateDmThreadMetaInState(prev, dmId, { unread: !currentUnread }))
        }
        onCopyLinkRow={(row) => {
          navigator.clipboard?.writeText(
            `${window.location.origin}${window.location.pathname}#/${row.kind}/${row.roomId}`
          );
          showToast('Link copied');
        }}
        onEditGroup={(g) => openCreator({ editGroup: g })}
        onDeleteGroup={handleDeleteGroup}
      />
    );
  }

  const showMiddleOnDesktop =
    shellTab !== 'manage' &&
    shellTab !== 'console' &&
    !(isAdmin && shellTab === 'spaces');
  const mobileTitle =
    shellTab === 'chats'
      ? 'Campus Hub'
      : shellTab === 'spaces'
        ? 'Spaces'
        : shellTab === 'dms'
          ? 'DMs'
          : 'Admin';

  return (
    <div className="h-[100dvh] w-full bg-[#111b21] text-[#e9edef] flex overflow-hidden">
      {/* Desktop Far-Left Slim Icon Rail */}
      {!isMobilePreviewIframe && (
        <IconRail
          user={user}
          activeSection={shellTab}
          totalUnreadCount={unreadDmCount}
          unreadDmCount={unreadDmCount}
          unreadQueryCount={unreadQueryCount}
          hideMobileView={isMobilePreviewIframe}
          onSelect={handleSelectShellSection}
          onOpenMobileView={() => setMobilePreview(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />
      )}

      {/* Desktop Middle Pane (stays open beside chat) */}
      {showMiddleOnDesktop && (
        <div className="hidden md:flex flex-col w-[360px] lg:w-[400px] shrink-0 h-full border-r border-[#222d34] bg-[#111b21]">
          {renderMiddleList()}
        </div>
      )}

      {/* Desktop Right Main Pane */}
      <div className="hidden md:flex flex-1 min-w-0 h-full flex-col bg-[#0b141a]">
        {renderMainPane()}
      </div>

      {/* MOBILE LAYOUT (<768px) */}
      <div className="flex md:hidden flex-1 flex-col h-full w-full min-w-0 overflow-hidden bg-[#111b21]">
        {mobilePaneOpen ? (
          <div className="flex-1 h-full min-h-0 animate-slide-in-right">{renderMainPane()}</div>
        ) : (
          <>
            {/* Mobile Top Bar (removed duplicate search icon) */}
            <header className="h-14 px-4 bg-[#0B141A] flex items-center justify-between shrink-0">
              <h1 className="text-[22px] font-bold text-[#E9EDEF] tracking-tight">{mobileTitle}</h1>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="h-8 w-8 rounded-full bg-[#005C4B] border border-[#21C063]/40 text-xs font-bold text-[#E9EDEF] flex items-center justify-center cursor-pointer"
                  aria-label="Open profile menu"
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="h-9 w-9 rounded-full hover:bg-[#202C33] text-[#E9EDEF] flex items-center justify-center cursor-pointer"
                  aria-label="More options"
                >
                  <DotsThreeVertical size={20} weight="bold" />
                </button>
              </div>
            </header>

            {/* Mobile Active Tab Body */}
            <div className="flex-1 min-h-0 overflow-hidden">
              {shellTab === 'manage' || shellTab === 'console' ? (
                <div className="h-full flex flex-col bg-[#111b21]">
                  {/* Clean Segmented Switcher for Mobile Admin Tab */}
                  <div className="px-4 py-2.5 border-b border-[#222d34] bg-[#202c33]">
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#111b21]">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileAdminTab('manage');
                          setShellTab('manage');
                          setMainView({ type: 'manage' });
                        }}
                        className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                          mobileAdminTab === 'manage'
                            ? 'bg-[#00a884]/20 text-[#00a884]'
                            : 'text-[#8696a0]'
                        }`}
                      >
                        Manage Groups
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileAdminTab('console');
                          setShellTab('console');
                          setMainView({ type: 'console' });
                        }}
                        className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                          mobileAdminTab === 'console'
                            ? 'bg-[#00a884]/20 text-[#00a884]'
                            : 'text-[#8696a0]'
                        }`}
                      >
                        Admin Console
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 pb-24">
                    {mobileAdminTab === 'manage' ? (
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
                    ) : (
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
                  </div>
                </div>
              ) : (
                renderMiddleList()
              )}
            </div>

            {/* Mobile FAB (#21C063, 56x56px, rounded-2xl) */}
            {!insideMobileChat && (
              <button
                type="button"
                onClick={() => {
                  if (isAdmin && (shellTab === 'chats' || shellTab === 'spaces' || shellTab === 'manage')) {
                    openCreator({ entityType: 'group' });
                  } else {
                    setNewDmSearch('');
                    setNewDmOpen(true);
                  }
                }}
                aria-label="New action"
                className="fixed right-4 bottom-20 z-30 w-14 h-14 rounded-2xl bg-[#21C063] hover:bg-[#25D366] active:scale-95 text-[#0B141A] shadow-lg shadow-black/40 flex items-center justify-center transition cursor-pointer"
              >
                {isAdmin && (shellTab === 'chats' || shellTab === 'spaces' || shellTab === 'manage') ? (
                  <Plus size={24} weight="bold" />
                ) : (
                  <NotePencil size={23} weight="bold" />
                )}
              </button>
            )}

            {/* Mobile Bottom Navigation Bar */}
            {!insideMobileChat && (
              <nav
                className={`h-[68px] bg-[#0B141A] border-t border-[#222D34]/80 px-2 grid ${
                  isAdmin ? 'grid-cols-4' : 'grid-cols-3'
                } items-center shrink-0 z-20`}
              >
                {(
                  [
                    { key: 'chats', label: 'Chats', icon: ChatCircleText, badge: unreadDmCount },
                    { key: 'spaces', label: 'Spaces', icon: UsersThree, badge: 0 },
                    { key: 'dms', label: 'DMs', icon: ChatsCircle, badge: unreadDmCount },
                    ...(isAdmin
                      ? [
                          {
                            key: 'manage' as const,
                            label: 'Admin',
                            icon: ShieldCheck,
                            badge: unreadQueryCount,
                          },
                        ]
                      : []),
                  ] as { key: ShellSection; label: string; icon: typeof ChatCircleText; badge: number }[]
                ).map(({ key, label, icon: Icon, badge }) => {
                  const active =
                    key === 'manage'
                      ? shellTab === 'manage' || shellTab === 'console'
                      : shellTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectShellSection(key)}
                      className="flex flex-col items-center justify-center gap-1 cursor-pointer"
                    >
                      <span
                        className={`relative w-16 h-8 rounded-full flex items-center justify-center transition ${
                          active ? 'bg-[#103529] text-[#21C063]' : 'text-[#8696A0]'
                        }`}
                      >
                        <Icon size={21} weight={active ? 'fill' : 'regular'} />
                        {badge > 0 && (
                          <span className="absolute -top-0.5 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#21C063] text-[#0B141A] text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {badge}
                          </span>
                        )}
                      </span>
                      <span
                        className={`text-[12px] ${
                          active ? 'font-bold text-[#E9EDEF]' : 'font-medium text-[#8696A0]'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}
          </>
        )}
      </div>

      {/* New Message User Picker Modal */}
      {newDmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setNewDmOpen(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[82dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#202c33] border border-[#222d34] overflow-hidden shadow-2xl animate-fade-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#222d34] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#e9edef]">New Message</h3>
              <button
                type="button"
                onClick={() => setNewDmOpen(false)}
                className="p-1.5 text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-4 py-2.5 border-b border-[#222d34] relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-7 top-1/2 -translate-y-1/2 text-[#8696a0]"
              />
              <input
                type="text"
                autoFocus
                value={newDmSearch}
                onChange={(e) => setNewDmSearch(e.target.value)}
                placeholder="Search campus users..."
                className="w-full min-h-[40px] rounded-lg bg-[#111b21] pl-9 pr-3 text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/60"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setNewDmOpen(false);
                  handleOpenDmWithUser(user.id);
                }}
                className="w-full min-h-[50px] px-3 py-2 rounded-xl hover:bg-[#2a3942] flex items-center gap-3 text-left cursor-pointer"
              >
                <div className="h-9 w-9 rounded-full bg-[#005c4b] flex items-center justify-center text-xs font-bold text-[#e9edef] shrink-0">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[#e9edef]">You (Message Yourself)</div>
                  <div className="text-[11px] text-[#8696a0]">Private scratchpad</div>
                </div>
              </button>
              {store.users
                .filter((u) => u.id !== user.id)
                .filter((u) => {
                  const q = newDmSearch.trim().toLowerCase();
                  return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
                })
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setNewDmOpen(false);
                      handleOpenDmWithUser(u.id);
                    }}
                    className="w-full min-h-[50px] px-3 py-2 rounded-xl hover:bg-[#2a3942] flex items-center gap-3 text-left cursor-pointer"
                  >
                    <UserCircle size={32} weight="fill" className="text-[#8696a0] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#e9edef] truncate">{u.name}</div>
                      <div className="text-[11px] text-[#8696a0] truncate">{u.email}</div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Shared Modals & Overlays */}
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
        onManageGroups={() => handleSelectShellSection('manage')}
        onAdminConsole={() => handleSelectShellSection('console')}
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

      {/* Item Action Sheet */}
      {actionItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
          onClick={() => setActionItem(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#202c33] border border-[#222d34] p-4 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#222d34]">
              <span className="text-sm font-bold text-[#e9edef] truncate">{actionItem.name}</span>
              <button
                type="button"
                onClick={() => setActionItem(null)}
                className="p-1.5 text-[#8696a0] cursor-pointer"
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
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-xs font-semibold text-[#e9edef] flex items-center gap-2.5 cursor-pointer"
            >
              {pinnedKeys.includes(actionItem.key) ? (
                <>
                  <PushPinSlash size={16} className="text-[#00a884]" /> Unpin
                </>
              ) : (
                <>
                  <PushPin size={16} className="text-[#00a884]" /> Pin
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
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-xs font-semibold text-[#e9edef] flex items-center gap-2.5 cursor-pointer"
            >
              <Copy size={16} className="text-[#8696a0]" /> Copy link
            </button>
            {isAdmin && (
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
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-[#2a3942] text-xs font-semibold text-[#e9edef] flex items-center gap-2.5 cursor-pointer"
                >
                  <PencilSimple size={16} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = actionItem;
                    setActionItem(null);
                    if (target.folder) handleDeleteFolder(target.folder.id, 'move_out');
                    else if (target.group) handleDeleteGroup(target.group.id);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/15 text-xs font-semibold text-rose-300 flex items-center gap-2.5 cursor-pointer"
                >
                  <Trash size={16} /> Delete
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toast && (
        <div className="fixed left-4 bottom-20 md:bottom-6 z-50 rounded-xl bg-[#202c33] border border-[#222d34] px-3.5 py-2.5 shadow-2xl flex items-center gap-3 text-xs text-[#e9edef] animate-fade-slide-up">
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="font-bold text-[#00a884] cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
