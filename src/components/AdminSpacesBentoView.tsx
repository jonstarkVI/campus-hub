import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bed,
  Books,
  Buildings,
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
  HostelVisibilityType,
} from '../types/campus';
import type { CreatorInitialPreset } from './GuidedCreatorModal';
import { pluralize } from '../utils/format';

type DrillView =
  | { type: 'root' }
  | { type: 'dept_section'; section: DeptSection }
  | { type: 'hostel_block'; blockId: string }
  | { type: 'day_scholars' };

interface AdminSpacesBentoViewProps {
  departments: Department[];
  hostelBlocks: HostelBlock[];
  folders: Folder[];
  groups: Group[];
  onOpenGroup: (group: Group) => void;
  onOpenFolder: (folder: Folder) => void;
  onOpenCreator: (preset?: CreatorInitialPreset) => void;
}

export function AdminSpacesBentoView({
  departments,
  hostelBlocks,
  folders,
  groups,
  onOpenGroup,
  onOpenFolder,
  onOpenCreator,
}: AdminSpacesBentoViewProps) {
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<number | 'all'>('all');
  const [hostelFilter, setHostelFilter] = useState<'all' | HostelVisibilityType>('all');
  const [drill, setDrill] = useState<DrillView>({ type: 'root' });

  const filteredDeptGroups = useMemo(
    () =>
      groups.filter((g) => {
        if (g.scope !== 'department') return false;
        if (deptFilter !== 'all' && !g.visibility.departmentIds.includes(deptFilter)) return false;
        if (
          yearFilter !== 'all' &&
          g.visibility.years.length > 0 &&
          !g.visibility.years.includes(yearFilter)
        ) {
          return false;
        }
        return true;
      }),
    [groups, deptFilter, yearFilter]
  );

  const filteredDeptFolders = useMemo(
    () =>
      folders.filter((f) => {
        if (f.scope !== 'department') return false;
        if (deptFilter !== 'all' && !f.visibility.departmentIds.includes(deptFilter)) return false;
        if (
          yearFilter !== 'all' &&
          f.visibility.years.length > 0 &&
          !f.visibility.years.includes(yearFilter)
        ) {
          return false;
        }
        return true;
      }),
    [folders, deptFilter, yearFilter]
  );

  const generalGroups = filteredDeptGroups.filter((g) => (g.deptSection ?? 'general') === 'general');
  const coreGroups = filteredDeptGroups.filter((g) => g.deptSection === 'core');
  const electiveGroups = filteredDeptGroups.filter((g) => g.deptSection === 'elective');

  const generalCount =
    generalGroups.length +
    filteredDeptFolders.filter((f) => (f.deptSection ?? 'general') === 'general').length;
  const coreCount =
    coreGroups.length + filteredDeptFolders.filter((f) => f.deptSection === 'core').length;
  const electiveCount =
    electiveGroups.length + filteredDeptFolders.filter((f) => f.deptSection === 'elective').length;

  const visibleBlocks = useMemo(
    () =>
      hostelBlocks.filter((b) => hostelFilter === 'all' || b.hostelType === hostelFilter),
    [hostelBlocks, hostelFilter]
  );

  const showDayScholarsCard = hostelFilter === 'all' || hostelFilter === 'day_scholar';
  const dayScholarGroups = groups.filter(
    (g) => g.scope === 'hostel' && g.visibility.hostelTypes.includes('day_scholar')
  );

  const universalFolders = folders.filter((f) => f.scope === 'universal' && !f.parentId);
  const universalGroups = groups.filter((g) => g.scope === 'universal' && !g.parentId);

  // Drill-down sub-views
  if (drill.type !== 'root') {
    let title = '';
    let subtitle = '';
    let listGroups: Group[] = [];
    let listFolders: Folder[] = [];
    let createPreset: CreatorInitialPreset = { entityType: 'group' };

    if (drill.type === 'dept_section') {
      const labelMap: Record<DeptSection, string> = {
        general: 'Department General',
        core: 'Core Subjects',
        elective: 'Elective Subjects',
      };
      title = labelMap[drill.section];
      subtitle = `${deptFilter === 'all' ? 'All Departments' : departments.find((d) => d.id === deptFilter)?.name ?? ''} · ${yearFilter === 'all' ? 'All Years' : `Year ${yearFilter}`}`;
      listGroups = filteredDeptGroups.filter((g) => (g.deptSection ?? 'general') === drill.section);
      listFolders = filteredDeptFolders.filter((f) => (f.deptSection ?? 'general') === drill.section);
      createPreset = {
        entityType: 'group',
        scope: 'department',
        deptSection: drill.section,
        departmentId: deptFilter === 'all' ? departments[0]?.id : deptFilter,
      };
    } else if (drill.type === 'hostel_block') {
      const block = hostelBlocks.find((b) => b.id === drill.blockId);
      title = block
        ? `${block.hostelType === 'mens' ? "Men's" : "Women's"} · ${block.name}`
        : 'Hostel Block';
      subtitle = 'Hostel block rooms';
      listGroups = groups.filter(
        (g) => g.scope === 'hostel' && g.visibility.hostelBlockIds.includes(drill.blockId)
      );
      listFolders = folders.filter(
        (f) => f.scope === 'hostel' && f.visibility.hostelBlockIds.includes(drill.blockId)
      );
      createPreset = {
        entityType: 'group',
        scope: 'hostel',
        hostelTypes: block ? [block.hostelType] : ['mens'],
        hostelBlockIds: block ? [block.id] : [],
      };
    } else {
      title = 'Day Scholars';
      subtitle = 'Day scholar rooms';
      listGroups = dayScholarGroups;
      listFolders = folders.filter(
        (f) => f.scope === 'hostel' && f.visibility.hostelTypes.includes('day_scholar')
      );
      createPreset = {
        entityType: 'group',
        scope: 'hostel',
        hostelTypes: ['day_scholar'],
      };
    }

    return (
      <div className="h-full overflow-y-auto bg-[#0B141A] px-4 sm:px-6 py-5 pb-28 animate-slide-in-right">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrill({ type: 'root' })}
                className="h-10 w-10 rounded-full bg-[#202C33] hover:bg-[#2A3942] text-[#E9EDEF] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Back to Spaces"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[#E9EDEF] truncate">{title}</h2>
                <p className="text-xs text-[#8696A0] truncate">{subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenCreator(createPreset)}
              className="min-h-[40px] px-3.5 rounded-full bg-[#21C063] hover:bg-[#25D366] text-[#0B141A] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus size={14} weight="bold" /> Add Group
            </button>
          </div>

          {listFolders.length === 0 && listGroups.length === 0 ? (
            <div className="rounded-2xl bg-[#182229] border border-[#222D34] p-8 text-center text-sm text-[#8696A0]">
              No spaces here yet. Tap &ldquo;+ Add Group&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {listFolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOpenFolder(f)}
                  className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 flex items-center gap-3 text-left active:scale-[0.98] transition cursor-pointer"
                >
                  <div className="h-10 w-10 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                    <FolderIcon size={20} weight="fill" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#E9EDEF] truncate">{f.name}</div>
                    <div className="text-[11px] text-[#8696A0]">Folder</div>
                  </div>
                </button>
              ))}
              {listGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onOpenGroup(g)}
                  className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 flex items-center gap-3 text-left active:scale-[0.98] transition cursor-pointer"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#103529] text-[#21C063] flex items-center justify-center shrink-0">
                    <UsersThree size={20} weight="fill" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#E9EDEF] truncate">{g.name}</div>
                    <div className="text-[11px] text-[#8696A0] flex items-center gap-1.5">
                      {g.scope === 'department' && g.visibility.departmentIds[0] && (
                        <span>
                          {departments.find((d) => d.id === g.visibility.departmentIds[0])?.name}
                        </span>
                      )}
                      {g.visibility.years.length > 0 && (
                        <span className="tabular-nums">Yr {g.visibility.years.join(',')}</span>
                      )}
                      {g.scope === 'hostel' && <span>Room</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#0B141A] px-4 sm:px-6 py-5 pb-28">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Desktop Title Row */}
        <div className="hidden md:flex items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold text-[#E9EDEF] tracking-tight">Spaces</h1>
            <p className="text-xs text-[#8696A0]">
              Browse campus departments, subjects, hostels &amp; universal rooms
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCreator({ entityType: 'group' })}
            className="min-h-[40px] px-4 rounded-full bg-[#21C063] hover:bg-[#25D366] text-[#0B141A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} weight="bold" /> Create Space
          </button>
        </div>

        {/* SECTION 1 — DEPARTMENTS */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8696A0] flex items-center gap-1.5">
              <Buildings size={14} weight="fill" className="text-blue-400" />
              DEPARTMENTS
            </h2>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDeptFilter('all')}
                className={`h-7 px-3 rounded-full text-xs font-medium cursor-pointer ${
                  deptFilter === 'all'
                    ? 'bg-[#103529] text-[#D9FDD3]'
                    : 'bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF]'
                }`}
              >
                All
              </button>
              {departments.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDeptFilter(d.id)}
                  className={`h-7 px-3 rounded-full text-xs font-medium cursor-pointer ${
                    deptFilter === d.id
                      ? 'bg-[#103529] text-[#D9FDD3]'
                      : 'bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF]'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          {/* Year Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(['all', 1, 2, 3, 4] as const).map((yr) => (
              <button
                key={String(yr)}
                type="button"
                onClick={() => setYearFilter(yr)}
                className={`h-7 px-3 rounded-full text-xs font-medium tabular-nums shrink-0 cursor-pointer ${
                  yearFilter === yr
                    ? 'bg-[#2A3942] text-[#E9EDEF] ring-1 ring-[#21C063]/40'
                    : 'bg-[#182229] text-[#8696A0] hover:text-[#E9EDEF]'
                }`}
              >
                {yr === 'all' ? 'All Years' : `Yr ${yr}`}
              </button>
            ))}
          </div>

          {/* Bento Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setDrill({ type: 'dept_section', section: 'general' })}
              className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 text-left active:scale-[0.98] transition space-y-3 cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center">
                <Buildings size={20} weight="fill" />
              </div>
              <div>
                <div className="text-[15px] font-bold text-[#E9EDEF]">Department General</div>
                <div className="text-xs text-[#8696A0] tabular-nums mt-0.5">
                  {pluralize(generalCount, 'room')}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDrill({ type: 'dept_section', section: 'core' })}
              className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 text-left active:scale-[0.98] transition space-y-3 cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center">
                <Books size={20} weight="fill" />
              </div>
              <div>
                <div className="text-[15px] font-bold text-[#E9EDEF]">Core Subjects</div>
                <div className="text-xs text-[#8696A0] tabular-nums mt-0.5">
                  {pluralize(coreCount, 'subject')}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDrill({ type: 'dept_section', section: 'elective' })}
              className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 text-left active:scale-[0.98] transition space-y-3 cursor-pointer"
            >
              <div className="h-10 w-10 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center">
                <Books size={20} weight="fill" />
              </div>
              <div>
                <div className="text-[15px] font-bold text-[#E9EDEF]">Elective Subjects</div>
                <div className="text-xs text-[#8696A0] tabular-nums mt-0.5">
                  {pluralize(electiveCount, 'elective')}
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* SECTION 2 — HOSTELS & DAY SCHOLARS */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8696A0] flex items-center gap-1.5">
              <Bed size={14} weight="fill" className="text-amber-400" />
              HOSTELS &amp; DAY SCHOLARS
            </h2>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'mens', label: "Men's" },
                  { key: 'womens', label: "Women's" },
                  { key: 'day_scholar', label: 'Day Scholar' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setHostelFilter(opt.key)}
                  className={`h-7 px-3 rounded-full text-xs font-medium shrink-0 cursor-pointer ${
                    hostelFilter === opt.key
                      ? 'bg-[#103529] text-[#D9FDD3]'
                      : 'bg-[#202C33] text-[#8696A0] hover:text-[#E9EDEF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {hostelFilter !== 'day_scholar' &&
              visibleBlocks.map((block) => {
                const count = groups.filter(
                  (g) => g.scope === 'hostel' && g.visibility.hostelBlockIds.includes(block.id)
                ).length;
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => setDrill({ type: 'hostel_block', blockId: block.id })}
                    className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 text-left active:scale-[0.98] transition space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-9 w-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                        <Bed size={18} weight="fill" />
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#202C33] text-[#8696A0]">
                        {block.hostelType === 'mens' ? "Men's" : "Women's"}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#E9EDEF] truncate">{block.name}</div>
                      <div className="text-[11px] text-[#8696A0] tabular-nums">
                        {pluralize(count, 'room')}
                      </div>
                    </div>
                  </button>
                );
              })}

            {showDayScholarsCard && (
              <button
                type="button"
                onClick={() => setDrill({ type: 'day_scholars' })}
                className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 text-left active:scale-[0.98] transition space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
                    <UsersThree size={18} weight="fill" />
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#202C33] text-[#8696A0]">
                    Commute
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#E9EDEF] truncate">Day Scholars</div>
                  <div className="text-[11px] text-[#8696A0] tabular-nums">
                    {pluralize(dayScholarGroups.length, 'room')}
                  </div>
                </div>
              </button>
            )}
          </div>
        </section>

        {/* SECTION 3 — UNIVERSAL */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#8696A0] flex items-center gap-1.5">
            <Globe size={14} weight="fill" className="text-[#21C063]" />
            UNIVERSAL
          </h2>

          {universalFolders.length === 0 && universalGroups.length === 0 ? (
            <div className="rounded-2xl bg-[#182229] border border-[#222D34] p-6 text-center text-xs text-[#8696A0]">
              No universal spaces yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {universalFolders.map((f) => {
                const count = groups.filter((g) => g.parentId === f.id).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onOpenFolder(f)}
                    className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 flex items-center gap-3 text-left active:scale-[0.98] transition cursor-pointer"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#103529] text-[#21C063] flex items-center justify-center shrink-0">
                      <FolderIcon size={20} weight="fill" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#E9EDEF] truncate">{f.name}</div>
                      <div className="text-[11px] text-[#8696A0] tabular-nums">
                        {pluralize(count, 'room')}
                      </div>
                    </div>
                  </button>
                );
              })}
              {universalGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onOpenGroup(g)}
                  className="rounded-2xl bg-[#182229] hover:bg-[#202C33] border border-[#222D34] p-4 flex items-center gap-3 text-left active:scale-[0.98] transition cursor-pointer"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#103529] text-[#21C063] flex items-center justify-center shrink-0">
                    <Globe size={20} weight="fill" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#E9EDEF] truncate">{g.name}</div>
                    <div className="text-[11px] text-[#8696A0] truncate">
                      {g.description || 'Universal room'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
