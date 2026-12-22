import { useMemo, useState } from 'react';
import {
  Bed,
  Buildings,
  CaretDown,
  CaretRight,
  ChatCircleText,
  Check,
  Eye,
  Folder as FolderIcon,
  FolderOpen,
  Globe,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import type {
  Department,
  DeptSection,
  Folder,
  Group,
  HostelBlock,
  HostelType,
} from '../types/campus';
import type { CreatorInitialPreset } from './GuidedCreatorModal';

interface ManageGroupsViewProps {
  departments: Department[];
  hostelBlocks: HostelBlock[];
  folders: Folder[];
  groups: Group[];
  onAddDepartment: (name: string) => { error?: string };
  onRenameDepartment: (id: string, name: string) => { error?: string };
  onDeleteDepartment: (id: string) => void;
  onAddBlock: (name: string, hostelType: HostelType) => { error?: string };
  onRenameBlock: (id: string, name: string) => { error?: string };
  onDeleteBlock: (id: string) => void;
  onOpenCreator: (preset?: CreatorInitialPreset) => void;
  onOpenSimulator: () => void;
  onOpenFolder: (folder: Folder) => void;
  onOpenGroup: (group: Group) => void;
  onDeleteFolder: (folderId: string, mode: 'move_out' | 'delete_children') => void;
  onDeleteGroup: (groupId: string) => void;
}

const DEPT_SECTIONS: { key: DeptSection; label: string }[] = [
  { key: 'general', label: 'Department General' },
  { key: 'core', label: 'Core Subjects' },
  { key: 'elective', label: 'Elective Subjects' },
];

export function ManageGroupsView({
  departments,
  hostelBlocks,
  folders,
  groups,
  onAddDepartment,
  onRenameDepartment,
  onDeleteDepartment,
  onAddBlock,
  onRenameBlock,
  onDeleteBlock,
  onOpenCreator,
  onOpenSimulator,
  onOpenFolder,
  onOpenGroup,
  onDeleteFolder,
  onDeleteGroup,
}: ManageGroupsViewProps) {
  const [setupOpen, setSetupOpen] = useState(true);
  const [search, setSearch] = useState('');

  // Department setup state
  const [deptInput, setDeptInput] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editingDeptName, setEditingDeptName] = useState('');

  // Hostel block setup state
  const [blockType, setBlockType] = useState<HostelType>('mens');
  const [blockInput, setBlockInput] = useState('');
  const [blockError, setBlockError] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editingBlockName, setEditingBlockName] = useState('');

  // Expanded folders & dept collapsibles
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [collapsedDepts, setCollapsedDepts] = useState<Record<string, boolean>>({});
  const [deptYearFilter, setDeptYearFilter] = useState<Record<string, number | 'all'>>({});

  // Folder delete prompt
  const [pendingDeleteFolder, setPendingDeleteFolder] = useState<Folder | null>(null);

  const q = search.trim().toLowerCase();

  function matchesSearch(text: string): boolean {
    if (!q) return true;
    return text.toLowerCase().includes(q);
  }

  function toggleFolder(id: string) {
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleAddDeptSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDeptError(null);
    const res = onAddDepartment(deptInput);
    if (res.error) setDeptError(res.error);
    else setDeptInput('');
  }

  function handleSaveDeptRename(id: string) {
    setDeptError(null);
    const res = onRenameDepartment(id, editingDeptName);
    if (res.error) setDeptError(res.error);
    else setEditingDeptId(null);
  }

  function handleAddBlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBlockError(null);
    const res = onAddBlock(blockInput, blockType);
    if (res.error) setBlockError(res.error);
    else setBlockInput('');
  }

  function handleSaveBlockRename(id: string) {
    setBlockError(null);
    const res = onRenameBlock(id, editingBlockName);
    if (res.error) setBlockError(res.error);
    else setEditingBlockId(null);
  }

  const mensBlocks = useMemo(
    () => hostelBlocks.filter((b) => b.hostelType === 'mens'),
    [hostelBlocks]
  );
  const womensBlocks = useMemo(
    () => hostelBlocks.filter((b) => b.hostelType === 'womens'),
    [hostelBlocks]
  );

  // Render a single Group row
  function renderGroupRow(group: Group, nested = false) {
    if (!matchesSearch(group.name)) return null;
    const isRestricted = group.visibility.mode !== 'universal';
    return (
      <div
        key={group.id}
        className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition ${
          nested ? 'ml-6' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <UsersThree size={16} className="text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 truncate flex items-center gap-1.5">
              <span>{group.name}</span>
              {group.kind && group.kind !== 'chat' && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400 uppercase">
                  {group.kind}
                </span>
              )}
              {isRestricted && group.visibility.years.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 tabular-nums">
                  Yr {group.visibility.years.join(',')}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onOpenGroup(group)}
            className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-emerald-500/15 text-[11px] font-medium text-zinc-200 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <ChatCircleText size={13} />
            <span className="hidden sm:inline">Open Chat</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCreator({ editGroup: group })}
            className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
            title="Edit group"
          >
            <PencilSimple size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteGroup(group.id)}
            className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
            title="Delete group"
          >
            <Trash size={14} />
          </button>
        </div>
      </div>
    );
  }

  // Render an expandable Folder row with its nested groups
  function renderFolderBlock(folder: Folder) {
    const childGroups = groups.filter((g) => g.parentId === folder.id);
    const matchingChildren = childGroups.filter((g) => matchesSearch(g.name));
    if (q && !matchesSearch(folder.name) && matchingChildren.length === 0) return null;

    const expanded = Boolean(expandedFolders[folder.id] || q);

    return (
      <div key={folder.id} className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.05] transition">
          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
          >
            {expanded ? (
              <CaretDown size={14} className="text-zinc-400 shrink-0" />
            ) : (
              <CaretRight size={14} className="text-zinc-400 shrink-0" />
            )}
            {expanded ? (
              <FolderOpen size={16} weight="fill" className="text-violet-400 shrink-0" />
            ) : (
              <FolderIcon size={16} weight="fill" className="text-violet-400 shrink-0" />
            )}
            <span className="text-xs font-semibold text-white truncate">{folder.name}</span>
            <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
              {childGroups.length}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenCreator({
                  entityType: 'group',
                  scope: folder.scope,
                  parentId: folder.id,
                  deptSection: folder.deptSection,
                  departmentId: folder.visibility.departmentIds[0],
                  hostelTypes: folder.visibility.hostelTypes,
                  hostelBlockIds: folder.visibility.hostelBlockIds,
                })
              }
              className="h-8 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
              title="Add group inside this folder"
            >
              <Plus size={12} weight="bold" />
              <span className="hidden sm:inline">Add Group</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenFolder(folder)}
              className="h-8 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-[11px] text-zinc-300 cursor-pointer"
            >
              Open
            </button>
            <button
              type="button"
              onClick={() => onOpenCreator({ editFolder: folder })}
              className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              title="Edit folder"
            >
              <PencilSimple size={14} />
            </button>
            <button
              type="button"
              onClick={() => setPendingDeleteFolder(folder)}
              className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
              title="Delete folder"
            >
              <Trash size={14} />
            </button>
          </div>
        </div>

        {expanded && childGroups.length > 0 && (
          <div className="space-y-1.5">
            {childGroups.map((g) => renderGroupRow(g, true))}
          </div>
        )}
      </div>
    );
  }

  // Universal items
  const universalFolders = folders.filter((f) => f.scope === 'universal' && !f.parentId);
  const universalGroups = groups.filter((g) => g.scope === 'universal' && !g.parentId);

  return (
    <div className="space-y-5 pb-20">
      {/* Header & Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-white">Manage Groups</h1>
          <p className="text-xs text-zinc-400">
            Departments, hostel blocks, folders, groups &amp; visibility
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSimulator}
            className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Eye size={15} />
            Test Visibility
          </button>
          <button
            type="button"
            onClick={() => onOpenCreator({ entityType: 'group' })}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} weight="bold" />
            Create
          </button>
        </div>
      </div>

      {/* Collapsible Setup Panel */}
      <section className="bento-card rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setSetupOpen((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-white/[0.02] cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Buildings size={16} className="text-blue-400" />
            <span className="text-sm font-semibold text-white">
              Setup: Departments &amp; Hostel Blocks
            </span>
            <span className="text-[11px] text-zinc-500 tabular-nums">
              {departments.length} depts · {hostelBlocks.length} blocks
            </span>
          </div>
          <CaretDown
            size={16}
            className={`text-zinc-400 transition-transform ${setupOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {setupOpen && (
          <div className="px-5 pb-5 pt-2 border-t border-white/[0.08] grid md:grid-cols-2 gap-5">
            {/* Departments */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-zinc-300">Departments</div>
              <form onSubmit={handleAddDeptSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={deptInput}
                  onChange={(e) => setDeptInput(e.target.value)}
                  placeholder="e.g. Computer Science"
                  className="flex-1 min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus size={14} weight="bold" />
                  Add Dept
                </button>
              </form>
              {deptError && <p className="text-[11px] text-rose-400">{deptError}</p>}

              {departments.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">No departments created yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {departments.map((d) =>
                    editingDeptId === d.id ? (
                      <div
                        key={d.id}
                        className="flex items-center gap-1 rounded-lg bg-white/[0.06] border border-emerald-500/50 px-2 py-1"
                      >
                        <input
                          type="text"
                          value={editingDeptName}
                          onChange={(e) => setEditingDeptName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveDeptRename(d.id);
                            if (e.key === 'Escape') setEditingDeptId(null);
                          }}
                          autoFocus
                          className="w-28 bg-transparent text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveDeptRename(d.id)}
                          className="text-emerald-400 cursor-pointer"
                        >
                          <Check size={13} weight="bold" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDeptId(null)}
                          className="text-zinc-400 cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div
                        key={d.id}
                        className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] pl-2.5 pr-1.5 py-1 text-xs text-zinc-200"
                      >
                        <span>{d.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeptId(d.id);
                            setEditingDeptName(d.name);
                          }}
                          className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                          title="Rename department"
                        >
                          <PencilSimple size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDepartment(d.id)}
                          className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                          title="Delete department"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Hostel Blocks */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-zinc-300">
                Hostel Blocks{' '}
                <span className="font-normal text-zinc-500">
                  (same name allowed in Men&apos;s &amp; Women&apos;s)
                </span>
              </div>
              <form onSubmit={handleAddBlockSubmit} className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {(['mens', 'womens'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setBlockType(t)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        blockType === t
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      {t === 'mens' ? "Men's Hostel" : "Women's Hostel"}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={blockInput}
                    onChange={(e) => setBlockInput(e.target.value)}
                    placeholder='e.g. "A" or "Block A"'
                    className="flex-1 min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={14} weight="bold" />
                    Add Block
                  </button>
                </div>
              </form>
              {blockError && <p className="text-[11px] text-rose-400">{blockError}</p>}

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { label: "Men's Hostel", list: mensBlocks },
                  { label: "Women's Hostel", list: womensBlocks },
                ].map(({ label, list }) => (
                  <div key={label} className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      {label}
                    </div>
                    {list.length === 0 ? (
                      <p className="text-[11px] text-zinc-500 italic">None</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {list.map((b) =>
                          editingBlockId === b.id ? (
                            <div
                              key={b.id}
                              className="flex items-center gap-1 rounded-lg bg-white/[0.06] border border-amber-500/50 px-2 py-1"
                            >
                              <input
                                type="text"
                                value={editingBlockName}
                                onChange={(e) => setEditingBlockName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveBlockRename(b.id);
                                  if (e.key === 'Escape') setEditingBlockId(null);
                                }}
                                autoFocus
                                className="w-16 bg-transparent text-xs text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveBlockRename(b.id)}
                                className="text-emerald-400 cursor-pointer"
                              >
                                <Check size={12} weight="bold" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBlockId(null)}
                                className="text-zinc-400 cursor-pointer"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ) : (
                            <div
                              key={b.id}
                              className="flex items-center gap-1 rounded-lg bg-white/[0.04] border border-white/[0.08] pl-2 pr-1 py-0.5 text-zinc-200"
                            >
                              <span>{b.name}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBlockId(b.id);
                                  setEditingBlockName(b.name);
                                }}
                                className="p-0.5 text-zinc-500 hover:text-white cursor-pointer"
                                title="Rename block"
                              >
                                <PencilSimple size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteBlock(b.id)}
                                className="p-0.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                                title="Delete block"
                              >
                                <Trash size={11} />
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Search Bar */}
      <div className="relative">
        <MagnifyingGlass
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search folders & groups..."
          className="w-full min-h-[44px] rounded-xl bg-[#12141B] border border-white/[0.08] pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
        />
      </div>

      {/* Section 1: Universal */}
      <section className="bento-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe size={16} weight="fill" className="text-teal-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">Universal</h2>
            <span className="text-[11px] text-zinc-500 tabular-nums">
              {universalFolders.length + universalGroups.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenCreator({ entityType: 'group', scope: 'universal' })}
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <Plus size={12} weight="bold" /> Add
          </button>
        </div>
        {universalFolders.length === 0 && universalGroups.length === 0 ? (
          <p className="text-xs text-zinc-500 italic">No universal folders or groups yet.</p>
        ) : (
          <div className="space-y-2">
            {universalFolders.map((f) => renderFolderBlock(f))}
            {universalGroups.map((g) => renderGroupRow(g))}
          </div>
        )}
      </section>

      {/* Section 2: Hostels */}
      <section className="bento-card rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bed size={16} weight="fill" className="text-amber-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">Hostels</h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenCreator({ entityType: 'group', scope: 'hostel' })}
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <Plus size={12} weight="bold" /> Add
          </button>
        </div>

        {(
          [
            { key: 'mens' as const, label: "Men's Hostel", blocks: mensBlocks },
            { key: 'womens' as const, label: "Women's Hostel", blocks: womensBlocks },
          ] as const
        ).map(({ key, label, blocks }) => {
          const allForTypeFolders = folders.filter(
            (f) => f.scope === 'hostel' && !f.parentId && f.visibility.hostelTypes.includes(key)
          );
          const allForTypeGroups = groups.filter(
            (g) => g.scope === 'hostel' && !g.parentId && g.visibility.hostelTypes.includes(key)
          );
          const generalFolders = allForTypeFolders.filter((f) => f.visibility.hostelBlockIds.length === 0);
          const generalGroups = allForTypeGroups.filter((g) => g.visibility.hostelBlockIds.length === 0);

          return (
            <div key={key} className="space-y-2.5">
              <div className="text-[11px] font-semibold text-amber-300/90">{label}</div>
              {generalFolders.map((f) => renderFolderBlock(f))}
              {generalGroups.map((g) => renderGroupRow(g))}
              {blocks.map((block) => {
                const bFolders = allForTypeFolders.filter((f) =>
                  f.visibility.hostelBlockIds.includes(block.id)
                );
                const bGroups = allForTypeGroups.filter((g) =>
                  g.visibility.hostelBlockIds.includes(block.id)
                );
                return (
                  <div
                    key={block.id}
                    className="rounded-xl bg-white/[0.02] border border-white/[0.06] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-200">{block.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCreator({
                            entityType: 'group',
                            scope: 'hostel',
                            hostelTypes: [key],
                            hostelBlockIds: [block.id],
                          })
                        }
                        className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus size={11} weight="bold" /> Group
                      </button>
                    </div>
                    {bFolders.length === 0 && bGroups.length === 0 ? (
                      <p className="text-[11px] text-zinc-500 italic">Empty block</p>
                    ) : (
                      <div className="space-y-1.5">
                        {bFolders.map((f) => renderFolderBlock(f))}
                        {bGroups.map((g) => renderGroupRow(g))}
                      </div>
                    )}
                  </div>
                );
              })}
              {blocks.length === 0 && generalFolders.length === 0 && generalGroups.length === 0 && (
                <p className="text-[11px] text-zinc-500 italic">No blocks or groups yet.</p>
              )}
            </div>
          );
        })}

        {/* Day Scholars */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-teal-300/90">Day Scholars</div>
          {(() => {
            const dsFolders = folders.filter(
              (f) =>
                f.scope === 'hostel' &&
                !f.parentId &&
                f.visibility.hostelTypes.includes('day_scholar')
            );
            const dsGroups = groups.filter(
              (g) =>
                g.scope === 'hostel' &&
                !g.parentId &&
                g.visibility.hostelTypes.includes('day_scholar')
            );
            if (dsFolders.length === 0 && dsGroups.length === 0) {
              return <p className="text-[11px] text-zinc-500 italic">No Day Scholar groups yet.</p>;
            }
            return (
              <div className="space-y-1.5">
                {dsFolders.map((f) => renderFolderBlock(f))}
                {dsGroups.map((g) => renderGroupRow(g))}
              </div>
            );
          })()}
        </div>
      </section>

      {/* Section 3: Departments */}
      <section className="bento-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Buildings size={16} weight="fill" className="text-blue-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Departments
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenCreator({ entityType: 'group', scope: 'department' })}
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <Plus size={12} weight="bold" /> Add
          </button>
        </div>

        {departments.length === 0 ? (
          <p className="text-xs text-zinc-500 italic">
            Create a department in Setup above to organize academic folders and groups.
          </p>
        ) : (
          <div className="space-y-3">
            {departments.map((dept) => {
              const collapsed = Boolean(collapsedDepts[dept.id]);
              const yrFilter = deptYearFilter[dept.id] ?? 'all';
              const deptFolders = folders.filter(
                (f) =>
                  f.scope === 'department' &&
                  !f.parentId &&
                  f.visibility.departmentIds.includes(dept.id) &&
                  (yrFilter === 'all' ||
                    f.visibility.years.length === 0 ||
                    f.visibility.years.includes(yrFilter))
              );
              const deptGroups = groups.filter(
                (g) =>
                  g.scope === 'department' &&
                  !g.parentId &&
                  g.visibility.departmentIds.includes(dept.id) &&
                  (yrFilter === 'all' ||
                    g.visibility.years.length === 0 ||
                    g.visibility.years.includes(yrFilter))
              );

              return (
                <div
                  key={dept.id}
                  className="rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedDepts((p) => ({ ...p, [dept.id]: !p[dept.id] }))
                    }
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-white/[0.03] cursor-pointer"
                  >
                    <span className="text-xs font-bold text-white">{dept.name}</span>
                    <CaretDown
                      size={14}
                      className={`text-zinc-400 transition-transform ${
                        collapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>

                  {!collapsed && (
                    <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-white/[0.05]">
                      {/* Year filter pills */}
                      <div className="flex flex-wrap gap-1">
                        {(['all', 1, 2, 3, 4] as const).map((yr) => (
                          <button
                            key={String(yr)}
                            type="button"
                            onClick={() =>
                              setDeptYearFilter((p) => ({ ...p, [dept.id]: yr }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold tabular-nums cursor-pointer ${
                              yrFilter === yr
                                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                : 'bg-white/[0.03] text-zinc-500 border border-white/[0.06]'
                            }`}
                          >
                            {yr === 'all' ? 'All' : `Yr ${yr}`}
                          </button>
                        ))}
                      </div>

                      {/* Subsections */}
                      {DEPT_SECTIONS.map(({ key, label }) => {
                        const secFolders = deptFolders.filter(
                          (f) => (f.deptSection ?? 'general') === key
                        );
                        const secGroups = deptGroups.filter(
                          (g) => (g.deptSection ?? 'general') === key
                        );
                        return (
                          <div key={key} className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-zinc-400">
                                {label}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenCreator({
                                    entityType: 'group',
                                    scope: 'department',
                                    departmentId: dept.id,
                                    deptSection: key,
                                  })
                                }
                                className="text-[10px] text-emerald-400 hover:text-emerald-300 cursor-pointer"
                              >
                                + Add
                              </button>
                            </div>
                            {secFolders.length === 0 && secGroups.length === 0 ? (
                              <p className="text-[11px] text-zinc-600 italic">Empty</p>
                            ) : (
                              <div className="space-y-1.5">
                                {secFolders.map((f) => renderFolderBlock(f))}
                                {secGroups.map((g) => renderGroupRow(g))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Folder Delete Confirmation Modal */}
      {pendingDeleteFolder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteFolder(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12141B] border border-white/[0.1] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-sm font-bold text-white">
                Delete folder &ldquo;{pendingDeleteFolder.name}&rdquo;?
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Choose what happens to any child groups or folders inside.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteFolder(pendingDeleteFolder.id, 'move_out');
                  setPendingDeleteFolder(null);
                }}
                className="min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-white cursor-pointer"
              >
                Move children out &amp; delete folder
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFolder(pendingDeleteFolder.id, 'delete_children');
                  setPendingDeleteFolder(null);
                }}
                className="min-h-[42px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-semibold text-rose-300 cursor-pointer"
              >
                Delete folder &amp; all children
              </button>
              <button
                type="button"
                onClick={() => setPendingDeleteFolder(null)}
                className="min-h-[38px] rounded-xl text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
