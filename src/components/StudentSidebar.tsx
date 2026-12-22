import {
  Bed,
  Books,
  Buildings,
  Fire,
  Globe,
  House,
  MagnifyingGlass,
  PushPin,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react';
import type { Folder, Group, User } from '../types/campus';

interface StudentSidebarProps {
  user: User;
  visibleFolders: Folder[];
  visibleGroups: Group[];
  pinnedKeys: string[];
  visitCounts: Record<string, number>;
  activeGroupId: string | null;
  activeSubjectSection: 'core' | 'elective' | null;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenGroup: (group: Group) => void;
  onOpenFolder: (folder: Folder) => void;
  onOpenSubjects: (section: 'core' | 'elective') => void;
  onOpenProfile: () => void;
}

export function StudentSidebar({
  user,
  visibleFolders,
  visibleGroups,
  pinnedKeys,
  visitCounts,
  activeGroupId,
  activeSubjectSection,
  onGoHome,
  onOpenSearch,
  onOpenGroup,
  onOpenFolder,
  onOpenSubjects,
  onOpenProfile,
}: StudentSidebarProps) {
  function resolveKey(key: string): { label: string; group?: Group; folder?: Folder } | null {
    if (key.startsWith('group:')) {
      const g = visibleGroups.find((x) => x.id === key.slice(6));
      return g ? { label: g.name, group: g } : null;
    }
    if (key.startsWith('folder:')) {
      const f = visibleFolders.find((x) => x.id === key.slice(7));
      return f ? { label: f.name, folder: f } : null;
    }
    return null;
  }

  const pinnedItems = pinnedKeys
    .map((k) => ({ key: k, item: resolveKey(k) }))
    .filter((x): x is { key: string; item: NonNullable<ReturnType<typeof resolveKey>> } => Boolean(x.item));

  const mostVisited = Object.entries(visitCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => ({ key: k, item: resolveKey(k) }))
    .filter((x): x is { key: string; item: NonNullable<ReturnType<typeof resolveKey>> } => Boolean(x.item))
    .slice(0, 4);

  const universalGroups = visibleGroups.filter((g) => g.scope === 'universal');
  const deptGroups = visibleGroups.filter(
    (g) => g.scope === 'department' && (g.deptSection ?? 'general') === 'general'
  );
  const hostelGroups = visibleGroups.filter((g) => g.scope === 'hostel');

  function renderGroupRow(g: Group) {
    const active = activeGroupId === g.id;
    return (
      <button
        key={g.id}
        type="button"
        onClick={() => onOpenGroup(g)}
        className={`relative w-full flex items-center gap-2.5 pl-3 pr-2.5 py-2 rounded-lg text-left text-xs transition cursor-pointer ${
          active
            ? 'bg-emerald-500/12 text-emerald-300 font-bold'
            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
        }`}
      >
        {active && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-emerald-500" />
        )}
        <UsersThree
          size={15}
          weight={active ? 'fill' : 'regular'}
          className={active ? 'text-emerald-400 shrink-0' : 'text-zinc-500 shrink-0'}
        />
        <span className="truncate">{g.name}</span>
      </button>
    );
  }

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 shrink-0 h-[100dvh] sticky top-0 bg-[#0D0F14] border-r border-white/[0.08]">
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="h-8 w-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Sparkle size={16} weight="fill" />
          </div>
          <span className="text-sm font-bold text-white">Campus Hub</span>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
          title="Search (Ctrl+K)"
        >
          <MagnifyingGlass size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        <button
          type="button"
          onClick={onGoHome}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-200 hover:bg-white/[0.05] cursor-pointer"
        >
          <House size={15} weight="fill" className="text-emerald-400" />
          Home
        </button>

        {pinnedItems.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              <PushPin size={11} weight="fill" className="text-emerald-400" />
              Pinned
            </div>
            {pinnedItems.map(({ key, item }) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  item.folder ? onOpenFolder(item.folder) : item.group && onOpenGroup(item.group)
                }
                className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-zinc-300 hover:bg-white/[0.04] cursor-pointer"
              >
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        )}

        {mostVisited.length > 0 && (
          <div className="space-y-1">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              <Fire size={11} className="text-amber-400" />
              Most Visited
            </div>
            {mostVisited.map(({ key, item }) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  item.folder ? onOpenFolder(item.folder) : item.group && onOpenGroup(item.group)
                }
                className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] cursor-pointer"
              >
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        )}

        {universalGroups.length > 0 && (
          <div className="space-y-0.5">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              <Globe size={11} className="text-teal-400" />
              Universal
            </div>
            {universalGroups.map(renderGroupRow)}
          </div>
        )}

        {deptGroups.length > 0 && (
          <div className="space-y-0.5">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              <Buildings size={11} className="text-blue-400" />
              Department
            </div>
            {deptGroups.map(renderGroupRow)}
          </div>
        )}

        {hostelGroups.length > 0 && (
          <div className="space-y-0.5">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              <Bed size={11} className="text-amber-400" />
              Hostel
            </div>
            {hostelGroups.map(renderGroupRow)}
          </div>
        )}

        <div className="space-y-0.5">
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
            <Books size={11} className="text-violet-400" />
            Subjects
          </div>
          <button
            type="button"
            onClick={() => onOpenSubjects('core')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer ${
              activeSubjectSection === 'core'
                ? 'bg-violet-500/15 text-violet-200 font-bold'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
            }`}
          >
            Core Subjects
          </button>
          <button
            type="button"
            onClick={() => onOpenSubjects('elective')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer ${
              activeSubjectSection === 'elective'
                ? 'bg-violet-500/15 text-violet-200 font-bold'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
            }`}
          >
            Elective Subjects
          </button>
        </div>
      </div>

      {/* Profile Footer */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="p-3 border-t border-white/[0.08] bg-[#0B0D12] flex items-center gap-2.5 text-left hover:bg-white/[0.03] cursor-pointer"
      >
        <div className="h-8 w-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-white truncate">{user.name}</div>
          <div className="text-[10px] text-zinc-500 truncate">{user.email}</div>
        </div>
      </button>
    </aside>
  );
}
