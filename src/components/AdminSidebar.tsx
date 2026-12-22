import { useState } from 'react';
import {
  Bed,
  Buildings,
  CaretDown,
  CaretRight,
  DeviceMobile,
  Folders,
  Globe,
  ShieldCheck,
  SignOut,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react';
import type { Department, DeptSection, Group, HostelBlock, User } from '../types/campus';

export type ActiveAdminNav =
  | { type: 'manage' }
  | { type: 'console' }
  | { type: 'group'; groupId: string }
  | { type: 'folder'; folderId: string };

interface AdminSidebarProps {
  user: User;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  groups: Group[];
  activeNav: ActiveAdminNav;
  unreadQueryCount: number;
  onSelectNav: (nav: ActiveAdminNav) => void;
  onToggleMobilePreview: () => void;
  onSignOut: () => void;
}

const DEPT_SECTIONS: { key: DeptSection; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'core', label: 'Core Subjects' },
  { key: 'elective', label: 'Elective Subjects' },
];

export function AdminSidebar({
  user,
  departments,
  hostelBlocks,
  groups,
  activeNav,
  unreadQueryCount,
  onSelectNav,
  onToggleMobilePreview,
  onSignOut,
}: AdminSidebarProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    universal: true,
    hostels: true,
    departments: true,
  });

  function toggleKey(key: string) {
    setOpenSections((prev) => ({ ...prev, [key]: !(prev[key] ?? true) }));
  }

  function renderGroupRow(group: Group) {
    const active = activeNav.type === 'group' && activeNav.groupId === group.id;
    return (
      <button
        key={group.id}
        type="button"
        onClick={() => onSelectNav({ type: 'group', groupId: group.id })}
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
        <span className="truncate flex-1">{group.name}</span>
        {group.visibility.years.length > 0 && (
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400 tabular-nums shrink-0">
            Yr {group.visibility.years.join(',')}
          </span>
        )}
      </button>
    );
  }

  const universalGroups = groups.filter((g) => g.scope === 'universal');
  const mensBlocks = hostelBlocks.filter((b) => b.hostelType === 'mens');
  const womensBlocks = hostelBlocks.filter((b) => b.hostelType === 'womens');
  const dayScholarGroups = groups.filter(
    (g) => g.scope === 'hostel' && g.visibility.hostelTypes.includes('day_scholar')
  );

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 shrink-0 h-[100dvh] sticky top-0 bg-[#0D0F14] border-r border-white/[0.08]">
      {/* Brand */}
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
          <Sparkle size={16} weight="fill" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-white truncate">Campus Hub</div>
          <div className="text-[10px] text-emerald-400 font-medium truncate">
            {user.adminTitle ?? 'Admin'}
          </div>
        </div>
      </div>

      {/* Scrollable Navigation Tree */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {/* UNIVERSAL */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => toggleKey('universal')}
            className="w-full px-2 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Globe size={12} className="text-teal-400" />
              Universal
            </span>
            {openSections.universal ? <CaretDown size={11} /> : <CaretRight size={11} />}
          </button>
          {openSections.universal && (
            <div className="space-y-0.5">
              {universalGroups.length === 0 ? (
                <p className="px-3 py-1 text-[11px] text-zinc-600 italic">No groups yet</p>
              ) : (
                universalGroups.map(renderGroupRow)
              )}
            </div>
          )}
        </div>

        {/* HOSTELS */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => toggleKey('hostels')}
            className="w-full px-2 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Bed size={12} className="text-amber-400" />
              Hostels
            </span>
            {openSections.hostels ? <CaretDown size={11} /> : <CaretRight size={11} />}
          </button>
          {openSections.hostels && (
            <div className="space-y-1.5 pl-1">
              {[...mensBlocks, ...womensBlocks].map((block) => {
                const key = `hb_${block.id}`;
                const label = `${block.hostelType === 'mens' ? "Men's" : "Women's"} · ${block.name}`;
                const blockGroups = groups.filter(
                  (g) => g.scope === 'hostel' && g.visibility.hostelBlockIds.includes(block.id)
                );
                const isOpen = openSections[key] ?? false;
                return (
                  <div key={block.id}>
                    <button
                      type="button"
                      onClick={() => toggleKey(key)}
                      className="w-full px-2 py-1 flex items-center justify-between text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <span className="truncate">{label}</span>
                      {isOpen ? <CaretDown size={10} /> : <CaretRight size={10} />}
                    </button>
                    {isOpen && (
                      <div className="pl-2 space-y-0.5">
                        {blockGroups.length === 0 ? (
                          <p className="px-3 py-0.5 text-[10px] text-zinc-600 italic">Empty</p>
                        ) : (
                          blockGroups.map(renderGroupRow)
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Day Scholars */}
              {dayScholarGroups.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => toggleKey('day_scholars')}
                    className="w-full px-2 py-1 flex items-center justify-between text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <span>Day Scholars</span>
                    {openSections.day_scholars ?? true ? (
                      <CaretDown size={10} />
                    ) : (
                      <CaretRight size={10} />
                    )}
                  </button>
                  {(openSections.day_scholars ?? true) && (
                    <div className="pl-2 space-y-0.5">
                      {dayScholarGroups.map(renderGroupRow)}
                    </div>
                  )}
                </div>
              )}

              {mensBlocks.length === 0 &&
                womensBlocks.length === 0 &&
                dayScholarGroups.length === 0 && (
                  <p className="px-3 py-1 text-[11px] text-zinc-600 italic">No hostels yet</p>
                )}
            </div>
          )}
        </div>

        {/* DEPARTMENTS */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => toggleKey('departments')}
            className="w-full px-2 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Buildings size={12} className="text-blue-400" />
              Departments
            </span>
            {openSections.departments ? <CaretDown size={11} /> : <CaretRight size={11} />}
          </button>
          {openSections.departments && (
            <div className="space-y-1.5 pl-1">
              {departments.length === 0 ? (
                <p className="px-3 py-1 text-[11px] text-zinc-600 italic">No departments yet</p>
              ) : (
                departments.map((dept) => {
                  const key = `dept_${dept.id}`;
                  const isOpen = openSections[key] ?? true;
                  const deptGroups = groups.filter(
                    (g) => g.scope === 'department' && g.visibility.departmentIds.includes(dept.id)
                  );
                  return (
                    <div key={dept.id}>
                      <button
                        type="button"
                        onClick={() => toggleKey(key)}
                        className="w-full px-2 py-1 flex items-center justify-between text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <span className="truncate">{dept.name}</span>
                        {isOpen ? <CaretDown size={10} /> : <CaretRight size={10} />}
                      </button>
                      {isOpen && (
                        <div className="pl-2 space-y-1">
                          {DEPT_SECTIONS.map(({ key: secKey, label }) => {
                            const secGroups = deptGroups.filter(
                              (g) => (g.deptSection ?? 'general') === secKey
                            );
                            if (secGroups.length === 0) return null;
                            return (
                              <div key={secKey} className="space-y-0.5">
                                <div className="px-2 pt-1 text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">
                                  {label}
                                </div>
                                {secGroups.map(renderGroupRow)}
                              </div>
                            );
                          })}
                          {deptGroups.length === 0 && (
                            <p className="px-3 py-0.5 text-[10px] text-zinc-600 italic">Empty</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Pinned Admin Controls */}
      <div className="p-2.5 border-t border-white/[0.08] space-y-1 bg-[#0B0D12]">
        <button
          type="button"
          onClick={onToggleMobilePreview}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.04] cursor-pointer"
        >
          <DeviceMobile size={16} />
          Mobile View
        </button>

        <button
          type="button"
          onClick={() => onSelectNav({ type: 'manage' })}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeNav.type === 'manage'
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'text-zinc-300 hover:bg-white/[0.04]'
          }`}
        >
          <Folders size={16} weight={activeNav.type === 'manage' ? 'fill' : 'regular'} />
          Manage Groups
        </button>

        <button
          type="button"
          onClick={() => onSelectNav({ type: 'console' })}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeNav.type === 'console'
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'text-zinc-300 hover:bg-white/[0.04]'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <ShieldCheck size={16} weight={activeNav.type === 'console' ? 'fill' : 'regular'} />
            Admin Console
          </span>
          {unreadQueryCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-zinc-950 text-[10px] font-bold tabular-nums">
              {unreadQueryCount}
            </span>
          )}
        </button>

        <div className="pt-1.5 mt-1.5 border-t border-white/[0.06] flex items-center justify-between gap-2 px-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-zinc-200 truncate">{user.name}</div>
            <div className="text-[10px] text-zinc-500 truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="p-2 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer shrink-0"
            title="Sign Out"
          >
            <SignOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
