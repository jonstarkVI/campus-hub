import { useRef } from 'react';
import {
  Bed,
  Books,
  Buildings,
  Clock,
  DotsThreeVertical,
  EnvelopeSimple,
  Folder as FolderIcon,
  Globe,
  PushPin,
  UsersThree,
} from '@phosphor-icons/react';
import type {
  Department,
  Folder,
  Group,
  HostelBlock,
  Message,
  User,
} from '../types/campus';
import { formatRelativeTime, getScopeBadgeClasses, pluralize } from '../utils/format';

export interface ActionItemTarget {
  key: string;
  kind: 'group' | 'folder';
  id: string;
  name: string;
  group?: Group;
  folder?: Folder;
}

interface SpaceRowProps {
  item: ActionItemTarget;
  subline: string;
  lastActivity: string;
  isPinned: boolean;
  bouncingKey: string | null;
  onOpen: () => void;
  onOpenMenu: (item: ActionItemTarget) => void;
}

function SpaceRow({
  item,
  subline,
  lastActivity,
  isPinned,
  bouncingKey,
  onOpen,
  onOpenMenu,
}: SpaceRowProps) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const scope = item.group?.scope ?? item.folder?.scope ?? 'universal';
  const deptSection = item.group?.deptSection ?? item.folder?.deptSection;
  const badgeClasses = getScopeBadgeClasses(scope, deptSection);

  function cancelPress() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  }

  function handlePointerDown(e: React.PointerEvent) {
    longPressedRef.current = false;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      onOpenMenu(item);
      cancelPress();
    }, 450);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!startPosRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > 10 || dy > 10) {
      cancelPress();
    }
  }

  function handleClick() {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    onOpen();
  }

  const IconComponent =
    item.kind === 'folder'
      ? FolderIcon
      : scope === 'hostel'
        ? Bed
        : scope === 'universal'
          ? Globe
          : deptSection === 'core' || deptSection === 'elective'
            ? Books
            : Buildings;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onPointerLeave={cancelPress}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="min-h-[64px] w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bento-card hover:border-white/[0.16] active:scale-[0.97] transition cursor-pointer select-none"
    >
      <div
        className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${badgeClasses}`}
      >
        <IconComponent size={20} weight="fill" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-white line-clamp-2 leading-snug">
            {item.name}
          </span>
          {isPinned && (
            <PushPin
              size={12}
              weight="fill"
              className={`text-emerald-400 shrink-0 ${
                bouncingKey === item.key ? 'animate-pin-bounce' : ''
              }`}
            />
          )}
        </div>
        <div className="text-[11px] text-zinc-400 flex items-center gap-2 mt-0.5 tabular-nums">
          <span>{subline}</span>
          <span className="text-zinc-600">·</span>
          <span>{lastActivity}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenMenu(item);
        }}
        className="h-9 w-9 rounded-xl hover:bg-white/[0.08] text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        aria-label={`More actions for ${item.name}`}
      >
        <DotsThreeVertical size={18} weight="bold" />
      </button>
    </div>
  );
}

interface StudentHomeViewProps {
  user: User;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  visibleFolders: Folder[];
  visibleGroups: Group[];
  messagesByRoom: Record<string, Message[]>;
  pinnedKeys: string[];
  recentKeys: string[];
  bouncingKey: string | null;
  onOpenGroup: (group: Group) => void;
  onOpenFolder: (folder: Folder) => void;
  onOpenSubjects: (section: 'core' | 'elective') => void;
  onOpenActionMenu: (item: ActionItemTarget) => void;
  onMessageAdmin: () => void;
}

export function StudentHomeView({
  user,
  departments,
  hostelBlocks,
  visibleFolders,
  visibleGroups,
  messagesByRoom,
  pinnedKeys,
  recentKeys,
  bouncingKey,
  onOpenGroup,
  onOpenFolder,
  onOpenSubjects,
  onOpenActionMenu,
  onMessageAdmin,
}: StudentHomeViewProps) {
  const deptName = user.departmentId
    ? departments.find((d) => d.id === user.departmentId)?.name
    : undefined;
  const userBlock = user.hostelBlockId
    ? hostelBlocks.find((b) => b.id === user.hostelBlockId)
    : undefined;

  function getGroupMeta(group: Group) {
    const msgs = messagesByRoom[group.id] ?? [];
    const last = msgs[msgs.length - 1]?.createdAt ?? group.createdAt;
    return {
      subline: group.kind === 'files' ? pluralize(msgs.length, 'file') : pluralize(1, 'room'),
      lastActivity: formatRelativeTime(last),
    };
  }

  function getFolderMeta(folder: Folder) {
    const childCount = visibleGroups.filter((g) => g.parentId === folder.id).length;
    return {
      subline: pluralize(childCount, 'room'),
      lastActivity: formatRelativeTime(folder.createdAt),
    };
  }

  const universalFolders = visibleFolders.filter((f) => f.scope === 'universal' && !f.parentId);
  const universalGroups = visibleGroups.filter((g) => g.scope === 'universal' && !g.parentId);

  const deptGeneralFolders = visibleFolders.filter(
    (f) => f.scope === 'department' && !f.parentId && (f.deptSection ?? 'general') === 'general'
  );
  const deptGeneralGroups = visibleGroups.filter(
    (g) => g.scope === 'department' && !g.parentId && (g.deptSection ?? 'general') === 'general'
  );

  const hostelFolders = visibleFolders.filter((f) => f.scope === 'hostel' && !f.parentId);
  const hostelGroups = visibleGroups.filter((g) => g.scope === 'hostel' && !g.parentId);

  const coreCount =
    visibleGroups.filter((g) => g.scope === 'department' && g.deptSection === 'core').length +
    visibleFolders.filter((f) => f.scope === 'department' && f.deptSection === 'core').length;
  const electiveCount =
    visibleGroups.filter((g) => g.scope === 'department' && g.deptSection === 'elective').length +
    visibleFolders.filter((f) => f.scope === 'department' && f.deptSection === 'elective').length;

  const recentItems: ActionItemTarget[] = recentKeys
    .map<ActionItemTarget | null>((key) => {
      if (key.startsWith('group:')) {
        const g = visibleGroups.find((x) => x.id === key.slice(6));
        return g ? { key, kind: 'group', id: g.id, name: g.name, group: g } : null;
      }
      if (key.startsWith('folder:')) {
        const f = visibleFolders.find((x) => x.id === key.slice(7));
        return f ? { key, kind: 'folder', id: f.id, name: f.name, folder: f } : null;
      }
      return null;
    })
    .filter((x): x is ActionItemTarget => Boolean(x))
    .slice(0, 5);

  const hasAnything = visibleGroups.length > 0 || visibleFolders.length > 0;

  if (!hasAnything) {
    return (
      <div className="bento-card rounded-2xl p-8 text-center space-y-4 animate-fade-slide-up">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400">
          <UsersThree size={24} />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-white">
            No groups available for your profile yet
          </h2>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto">
            Once admins add departments, hostel blocks, and groups matching your profile, they will appear right here.
          </p>
        </div>
        <button
          type="button"
          onClick={onMessageAdmin}
          className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <EnvelopeSimple size={15} weight="fill" />
          Message Admin
        </button>
      </div>
    );
  }

  const hostelHeading =
    user.residence === 'day_scholar'
      ? 'DAY SCHOLARS'
      : userBlock
        ? `HOSTEL · ${userBlock.hostelType === 'mens' ? "MEN'S" : "WOMEN'S"} ${userBlock.name.toUpperCase()}`
        : 'HOSTEL';

  return (
    <div className="space-y-6 pb-24 md:pb-10 animate-slide-in-right">
      {/* UNIVERSAL */}
      {(universalFolders.length > 0 || universalGroups.length > 0) && (
        <section className="space-y-2">
          <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Globe size={13} className="text-teal-400" />
            UNIVERSAL
          </h2>
          <div className="space-y-2">
            {universalFolders.map((f) => {
              const meta = getFolderMeta(f);
              const key = `folder:${f.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'folder', id: f.id, name: f.name, folder: f }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenFolder(f)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
            {universalGroups.map((g) => {
              const meta = getGroupMeta(g);
              const key = `group:${g.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'group', id: g.id, name: g.name, group: g }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenGroup(g)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* DEPARTMENT */}
      {(deptGeneralFolders.length > 0 || deptGeneralGroups.length > 0) && (
        <section className="space-y-2">
          <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Buildings size={13} className="text-blue-400" />
            DEPARTMENT{deptName ? ` · ${deptName.toUpperCase()}` : ''}
          </h2>
          <div className="space-y-2">
            {deptGeneralFolders.map((f) => {
              const meta = getFolderMeta(f);
              const key = `folder:${f.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'folder', id: f.id, name: f.name, folder: f }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenFolder(f)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
            {deptGeneralGroups.map((g) => {
              const meta = getGroupMeta(g);
              const key = `group:${g.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'group', id: g.id, name: g.name, group: g }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenGroup(g)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* HOSTEL */}
      {(hostelFolders.length > 0 || hostelGroups.length > 0) && (
        <section className="space-y-2">
          <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Bed size={13} className="text-amber-400" />
            {hostelHeading}
          </h2>
          <div className="space-y-2">
            {hostelFolders.map((f) => {
              const meta = getFolderMeta(f);
              const key = `folder:${f.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'folder', id: f.id, name: f.name, folder: f }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenFolder(f)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
            {hostelGroups.map((g) => {
              const meta = getGroupMeta(g);
              const key = `group:${g.id}`;
              return (
                <SpaceRow
                  key={key}
                  item={{ key, kind: 'group', id: g.id, name: g.name, group: g }}
                  subline={meta.subline}
                  lastActivity={meta.lastActivity}
                  isPinned={pinnedKeys.includes(key)}
                  bouncingKey={bouncingKey}
                  onOpen={() => onOpenGroup(g)}
                  onOpenMenu={onOpenActionMenu}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* SUBJECTS — ONLY 2 Bento Folder Cards */}
      {(coreCount > 0 || electiveCount > 0) && (
        <section className="space-y-2">
          <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Books size={13} className="text-violet-400" />
            SUBJECTS
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenSubjects('core')}
              className="bento-card rounded-2xl p-4 text-left hover:border-violet-500/40 active:scale-[0.97] transition space-y-2.5 cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400">
                <Books size={20} weight="fill" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">Core Subjects</div>
                <div className="text-[11px] text-zinc-400 tabular-nums">
                  {pluralize(coreCount, 'space')}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onOpenSubjects('elective')}
              className="bento-card rounded-2xl p-4 text-left hover:border-violet-500/40 active:scale-[0.97] transition space-y-2.5 cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400">
                <Books size={20} weight="fill" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">Elective Subjects</div>
                <div className="text-[11px] text-zinc-400 tabular-nums">
                  {pluralize(electiveCount, 'space')}
                </div>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* RECENTLY VIEWED */}
      {recentItems.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <Clock size={13} />
            RECENTLY VIEWED
          </h2>
          <div className="space-y-1.5">
            {recentItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  item.folder ? onOpenFolder(item.folder) : item.group && onOpenGroup(item.group)
                }
                className="w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] text-left active:scale-[0.98] transition cursor-pointer"
              >
                {item.kind === 'folder' ? (
                  <FolderIcon size={16} weight="fill" className="text-violet-400 shrink-0" />
                ) : (
                  <UsersThree size={16} weight="fill" className="text-emerald-400 shrink-0" />
                )}
                <span className="text-xs font-medium text-zinc-200 truncate flex-1">
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
