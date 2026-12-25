import { useState } from 'react';
import {
  Bed,
  Books,
  Buildings,
  CaretDown,
  CaretRight,
  Folder as FolderIcon,
  Globe,
  Plus,
  UsersThree,
} from '@phosphor-icons/react';
import type {
  Department,
  DeptSection,
  Folder,
  Group,
  HostelBlock,
  User,
} from '../types/campus';

interface SpacesPaneProps {
  user: User;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  visibleFolders: Folder[];
  visibleGroups: Group[];
  activeRoomId: string | null;
  onSelectGroup: (group: Group) => void;
  onSelectFolder: (folder: Folder) => void;
  onOpenSubjects?: (section: 'core' | 'elective') => void;
  onAdminCreate?: () => void;
}

const DEPT_SECTIONS: { key: DeptSection; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'core', label: 'Core Subjects' },
  { key: 'elective', label: 'Elective Subjects' },
];

export function SpacesPane({
  user,
  departments,
  hostelBlocks,
  visibleFolders,
  visibleGroups,
  activeRoomId,
  onSelectGroup,
  onSelectFolder,
  onOpenSubjects,
  onAdminCreate,
}: SpacesPaneProps) {
  const isAdmin = user.role === 'admin';
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({
    universal: true,
    hostels: true,
    departments: true,
  });

  function toggle(key: string) {
    setOpenMap((p) => ({ ...p, [key]: !(p[key] ?? true) }));
  }

  function renderGroupItem(g: Group) {
    const active = activeRoomId === g.id;
    return (
      <button
        key={g.id}
        type="button"
        onClick={() => onSelectGroup(g)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition cursor-pointer ${
          active
            ? 'bg-[#2a3942] text-[#00a884] font-semibold'
            : 'text-[#e9edef] hover:bg-[#202c33]'
        }`}
      >
        <div
          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
            g.scope === 'hostel'
              ? 'bg-amber-500/20 text-amber-300'
              : g.scope === 'universal'
                ? 'bg-[#00a884]/20 text-[#00a884]'
                : 'bg-blue-500/20 text-blue-300'
          }`}
        >
          <UsersThree size={16} weight="fill" />
        </div>
        <span className="text-[13px] truncate flex-1">{g.name}</span>
        {isAdmin && g.visibility.years.length > 0 && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#202c33] text-[#8696a0] tabular-nums">
            Yr {g.visibility.years.join(',')}
          </span>
        )}
      </button>
    );
  }

  const universalGroups = visibleGroups.filter((g) => g.scope === 'universal' && !g.parentId);
  const universalFolders = visibleFolders.filter((f) => f.scope === 'universal' && !f.parentId);
  const mensBlocks = hostelBlocks.filter((b) => b.hostelType === 'mens');
  const womensBlocks = hostelBlocks.filter((b) => b.hostelType === 'womens');
  const dayScholarGroups = visibleGroups.filter(
    (g) => g.scope === 'hostel' && g.visibility.hostelTypes.includes('day_scholar')
  );

  return (
    <div className="flex flex-col h-full bg-[#0b141a]">
      <div className="hidden md:flex items-center justify-between px-4 h-[60px] shrink-0 bg-[#111b21] border-b border-[#222d34]">
        <h2 className="text-[22px] font-bold text-[#e9edef] tracking-tight">Spaces</h2>
        {isAdmin && onAdminCreate && (
          <button
            type="button"
            onClick={onAdminCreate}
            title="Create Space"
            className="h-9 w-9 rounded-full hover:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] flex items-center justify-center cursor-pointer"
          >
            <Plus size={20} weight="bold" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 pb-24 md:pb-6">
        {/* UNIVERSAL Community Card */}
        <section className="rounded-xl bg-[#111b21] border border-[#222d34] overflow-hidden">
          <button
            type="button"
            onClick={() => toggle('universal')}
            className="w-full px-3.5 py-3 bg-[#202c33] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#e9edef] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Globe size={15} weight="fill" className="text-[#00a884]" /> Universal
            </span>
            {openMap.universal ? <CaretDown size={14} className="text-[#8696a0]" /> : <CaretRight size={14} className="text-[#8696a0]" />}
          </button>
          {openMap.universal && (
            <div className="p-2 space-y-0.5 divide-y divide-[#222d34]/50">
              {universalFolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFolder(f)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-[#202c33] text-[#e9edef] cursor-pointer"
                >
                  <FolderIcon size={18} weight="fill" className="text-[#00a884]" />
                  <span className="text-[13px] font-medium truncate">{f.name}</span>
                </button>
              ))}
              {universalGroups.map(renderGroupItem)}
              {universalFolders.length === 0 && universalGroups.length === 0 && (
                <p className="px-3 py-2 text-xs text-[#8696a0] italic">No universal spaces yet</p>
              )}
            </div>
          )}
        </section>

        {/* HOSTELS Community Card */}
        <section className="rounded-xl bg-[#111b21] border border-[#222d34] overflow-hidden">
          <button
            type="button"
            onClick={() => toggle('hostels')}
            className="w-full px-3.5 py-3 bg-[#202c33] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#e9edef] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Bed size={15} weight="fill" className="text-amber-400" /> Hostels
            </span>
            {openMap.hostels ? <CaretDown size={14} className="text-[#8696a0]" /> : <CaretRight size={14} className="text-[#8696a0]" />}
          </button>
          {openMap.hostels &&
            (isAdmin ? (
              <div className="p-2 space-y-2">
                {[...mensBlocks, ...womensBlocks].map((block) => {
                  const key = `blk_${block.id}`;
                  const isOpen = openMap[key] ?? true;
                  const blockGroups = visibleGroups.filter(
                    (g) => g.scope === 'hostel' && g.visibility.hostelBlockIds.includes(block.id)
                  );
                  return (
                    <div key={block.id} className="rounded-lg bg-[#0b141a]/40 border border-[#222d34]/70 p-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        className="w-full px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-[#e9edef] cursor-pointer"
                      >
                        <span className="truncate">
                          {block.hostelType === 'mens' ? "Men's" : "Women's"} · {block.name}
                        </span>
                        {isOpen ? <CaretDown size={12} className="text-[#8696a0]" /> : <CaretRight size={12} className="text-[#8696a0]" />}
                      </button>
                      {isOpen && (
                        <div className="pl-1 space-y-0.5">
                          {blockGroups.length === 0 ? (
                            <p className="px-2 py-1 text-[11px] text-[#8696a0] italic">Empty</p>
                          ) : (
                            blockGroups.map(renderGroupItem)
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {dayScholarGroups.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2 py-1 text-xs font-semibold text-[#e9edef]">Day Scholars</div>
                    <div className="pl-1 space-y-0.5">{dayScholarGroups.map(renderGroupItem)}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {visibleGroups
                  .filter((g) => g.scope === 'hostel' && !g.parentId)
                  .map(renderGroupItem)}
                {visibleGroups.filter((g) => g.scope === 'hostel').length === 0 && (
                  <p className="px-3 py-2 text-xs text-[#8696a0] italic">No hostel spaces yet</p>
                )}
              </div>
            ))}
        </section>

        {/* DEPARTMENTS / SUBJECTS Community Card */}
        <section className="rounded-xl bg-[#111b21] border border-[#222d34] overflow-hidden">
          <button
            type="button"
            onClick={() => toggle('departments')}
            className="w-full px-3.5 py-3 bg-[#202c33] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#e9edef] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Buildings size={15} weight="fill" className="text-blue-400" />
              {isAdmin ? 'Departments' : 'Department & Subjects'}
            </span>
            {openMap.departments ? <CaretDown size={14} className="text-[#8696a0]" /> : <CaretRight size={14} className="text-[#8696a0]" />}
          </button>
          {openMap.departments &&
            (isAdmin ? (
              <div className="p-2 space-y-2">
                {departments.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-[#8696a0] italic">No departments yet</p>
                ) : (
                  departments.map((dept) => {
                    const key = `dept_${dept.id}`;
                    const isOpen = openMap[key] ?? true;
                    const deptGroups = visibleGroups.filter(
                      (g) => g.scope === 'department' && g.visibility.departmentIds.includes(dept.id)
                    );
                    return (
                      <div key={dept.id} className="rounded-lg bg-[#0b141a]/40 border border-[#222d34]/70 p-1.5">
                        <button
                          type="button"
                          onClick={() => toggle(key)}
                          className="w-full px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-[#e9edef] cursor-pointer"
                        >
                          <span className="truncate">{dept.name}</span>
                          {isOpen ? <CaretDown size={12} className="text-[#8696a0]" /> : <CaretRight size={12} className="text-[#8696a0]" />}
                        </button>
                        {isOpen && (
                          <div className="pl-1 space-y-1">
                            {DEPT_SECTIONS.map(({ key: secKey, label }) => {
                              const secGroups = deptGroups.filter(
                                (g) => (g.deptSection ?? 'general') === secKey
                              );
                              if (secGroups.length === 0) return null;
                              return (
                                <div key={secKey} className="space-y-0.5">
                                  <div className="px-2 pt-1 text-[10px] uppercase tracking-wider text-[#8696a0]">
                                    {label}
                                  </div>
                                  {secGroups.map(renderGroupItem)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="p-2 space-y-2">
                {visibleGroups
                  .filter((g) => g.scope === 'department' && (g.deptSection ?? 'general') === 'general')
                  .map(renderGroupItem)}

                <div className="grid grid-cols-2 gap-2 px-1 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenSubjects?.('core')}
                    className="rounded-xl bg-[#202c33] border border-[#222d34] p-3 text-left hover:bg-[#2a3942] transition cursor-pointer"
                  >
                    <Books size={18} weight="fill" className="text-[#00a884] mb-1" />
                    <div className="text-xs font-semibold text-[#e9edef]">Core Subjects</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSubjects?.('elective')}
                    className="rounded-xl bg-[#202c33] border border-[#222d34] p-3 text-left hover:bg-[#2a3942] transition cursor-pointer"
                  >
                    <Books size={18} weight="fill" className="text-[#00a884] mb-1" />
                    <div className="text-xs font-semibold text-[#e9edef]">Elective Subjects</div>
                  </button>
                </div>
              </div>
            ))}
        </section>
      </div>
    </div>
  );
}
