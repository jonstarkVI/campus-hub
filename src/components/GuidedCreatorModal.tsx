import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  Buildings,
  CaretDown,
  ChatCircleText,
  Check,
  Folder as FolderIcon,
  FolderOpen,
  Globe,
  Megaphone,
  Plus,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import type {
  Department,
  DeptSection,
  Folder,
  Group,
  GroupKind,
  HostelBlock,
  HostelType,
  HostelVisibilityType,
  ScopeType,
  User,
  VisibilityConfig,
} from '../types/campus';
import type { FolderUpsertPayload, GroupUpsertPayload } from '../store/campusStore';

export type CreatorEntityType = 'group' | 'folder';

export interface CreatorInitialPreset {
  entityType?: CreatorEntityType;
  scope?: ScopeType;
  parentId?: string | null;
  deptSection?: DeptSection;
  departmentId?: string;
  hostelTypes?: HostelVisibilityType[];
  hostelBlockIds?: string[];
  editFolder?: Folder;
  editGroup?: Group;
}

interface GuidedCreatorModalProps {
  open: boolean;
  preset?: CreatorInitialPreset | null;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  folders: Folder[];
  users: User[];
  onClose: () => void;
  onQuickAddDept: (name: string) => { error?: string; department?: Department };
  onQuickAddBlock: (
    name: string,
    hostelType: HostelType
  ) => { error?: string; block?: HostelBlock };
  onSubmitFolder: (payload: FolderUpsertPayload, editId?: string) => string | undefined;
  onSubmitGroup: (payload: GroupUpsertPayload, editId?: string) => string | undefined;
}

const GROUP_KINDS: { value: GroupKind; label: string; icon: typeof ChatCircleText }[] = [
  { value: 'chat', label: 'Chat', icon: ChatCircleText },
  { value: 'broadcast', label: 'Broadcast', icon: Megaphone },
  { value: 'forum', label: 'Forum', icon: UsersThree },
  { value: 'files', label: 'Files', icon: FolderOpen },
];

export function GuidedCreatorModal({
  open,
  preset,
  departments,
  hostelBlocks,
  folders,
  users,
  onClose,
  onQuickAddDept,
  onQuickAddBlock,
  onSubmitFolder,
  onSubmitGroup,
}: GuidedCreatorModalProps) {
  const isEditing = Boolean(preset?.editFolder || preset?.editGroup);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [entityType, setEntityType] = useState<CreatorEntityType>('group');
  const [name, setName] = useState('');
  const [groupKind, setGroupKind] = useState<GroupKind>('chat');
  const [scope, setScope] = useState<ScopeType>('universal');
  const [parentId, setParentId] = useState<string>('');

  // Hostel options
  const [hostelTarget, setHostelTarget] = useState<HostelVisibilityType>('mens');
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const [showInlineBlock, setShowInlineBlock] = useState(false);
  const [inlineBlockName, setInlineBlockName] = useState('');
  const [inlineBlockError, setInlineBlockError] = useState<string | null>(null);

  // Department options
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [deptSection, setDeptSection] = useState<DeptSection>('general');
  const [showInlineDept, setShowInlineDept] = useState(false);
  const [inlineDeptName, setInlineDeptName] = useState('');
  const [inlineDeptError, setInlineDeptError] = useState<string | null>(null);

  // More options (collapsed)
  const [moreOpen, setMoreOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [adminsOnly, setAdminsOnly] = useState(false);
  const [slowModeSeconds, setSlowModeSeconds] = useState(0);
  const [approveNewMembers, setApproveNewMembers] = useState(false);
  const [archived, setArchived] = useState(false);
  const [useSpecificMembers, setUseSpecificMembers] = useState(false);
  const [allowedUserIds, setAllowedUserIds] = useState<string[]>([]);
  const [excludedUserIds, setExcludedUserIds] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);

  // Initialize on open
  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowInlineBlock(false);
    setShowInlineDept(false);
    setInlineBlockName('');
    setInlineDeptName('');
    setInlineBlockError(null);
    setInlineDeptError(null);
    setMoreOpen(false);
    setStep(1);

    const editItem = preset?.editFolder ?? preset?.editGroup;
    if (editItem) {
      setEntityType(preset?.editFolder ? 'folder' : 'group');
      setName(editItem.name);
      setGroupKind(preset?.editGroup?.kind ?? 'chat');
      setScope(editItem.scope);
      setParentId(editItem.parentId ?? '');
      setHostelTarget(editItem.visibility.hostelTypes[0] ?? 'mens');
      setSelectedBlockIds(editItem.visibility.hostelBlockIds ?? []);
      setSelectedDeptId(editItem.visibility.departmentIds[0] ?? departments[0]?.id ?? '');
      setSelectedYear(editItem.visibility.years[0] ?? 'all');
      setDeptSection(editItem.deptSection ?? 'general');
      setDescription(editItem.description ?? '');
      setAdminsOnly(Boolean(editItem.settings?.adminsOnly));
      setSlowModeSeconds(editItem.settings?.slowModeSeconds ?? 0);
      setApproveNewMembers(Boolean(editItem.settings?.approveNewMembers));
      setArchived(Boolean(editItem.settings?.archived));
      setUseSpecificMembers(editItem.visibility.mode === 'specific_members');
      setAllowedUserIds(editItem.visibility.allowedUserIds ?? []);
      setExcludedUserIds(editItem.visibility.excludedUserIds ?? []);
    } else {
      setEntityType(preset?.entityType ?? 'group');
      setName('');
      setGroupKind('chat');
      setScope(preset?.scope ?? 'universal');
      setParentId(preset?.parentId ?? '');
      setHostelTarget(preset?.hostelTypes?.[0] ?? 'mens');
      setSelectedBlockIds(preset?.hostelBlockIds ?? []);
      setSelectedDeptId(preset?.departmentId ?? departments[0]?.id ?? '');
      setSelectedYear('all');
      setDeptSection(preset?.deptSection ?? 'general');
      setDescription('');
      setAdminsOnly(false);
      setSlowModeSeconds(0);
      setApproveNewMembers(false);
      setArchived(false);
      setUseSpecificMembers(false);
      setAllowedUserIds([]);
      setExcludedUserIds([]);
    }

    const t = setTimeout(() => nameInputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open, preset, departments]);

  const blocksForTarget = useMemo(() => {
    if (hostelTarget === 'day_scholar') return [];
    return hostelBlocks.filter((b) => b.hostelType === hostelTarget);
  }, [hostelBlocks, hostelTarget]);

  const availableParentFolders = useMemo(() => {
    const editingFolderId = preset?.editFolder?.id;
    return folders.filter((f) => {
      if (f.id === editingFolderId) return false;
      if (f.scope !== scope) return false;
      if (scope === 'hostel') {
        if (f.visibility.hostelTypes.length > 0 && !f.visibility.hostelTypes.includes(hostelTarget)) {
          return false;
        }
        if (selectedBlockIds.length > 0 && f.visibility.hostelBlockIds.length > 0) {
          return f.visibility.hostelBlockIds.some((id) => selectedBlockIds.includes(id));
        }
      }
      if (scope === 'department') {
        if (selectedDeptId && f.visibility.departmentIds.length > 0) {
          if (!f.visibility.departmentIds.includes(selectedDeptId)) return false;
        }
        if (f.deptSection && f.deptSection !== deptSection) return false;
      }
      return true;
    });
  }, [folders, scope, hostelTarget, selectedBlockIds, selectedDeptId, deptSection, preset?.editFolder?.id]);

  const studentUsers = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  if (!open) return null;

  function toggleBlock(id: string) {
    setSelectedBlockIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleInlineAddBlock() {
    if (hostelTarget === 'day_scholar') return;
    setInlineBlockError(null);
    const res = onQuickAddBlock(inlineBlockName, hostelTarget);
    if (res.error) {
      setInlineBlockError(res.error);
      return;
    }
    if (res.block) {
      setSelectedBlockIds((prev) => [...prev, res.block!.id]);
    }
    setInlineBlockName('');
    setShowInlineBlock(false);
  }

  function handleInlineAddDept() {
    setInlineDeptError(null);
    const res = onQuickAddDept(inlineDeptName);
    if (res.error) {
      setInlineDeptError(res.error);
      return;
    }
    if (res.department) {
      setSelectedDeptId(res.department.id);
    }
    setInlineDeptName('');
    setShowInlineDept(false);
  }

  function handleNext() {
    setError(null);
    if (step === 1) {
      if (!name.trim()) {
        setError(`Please enter a ${entityType} name.`);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  }

  function handleSubmit() {
    setError(null);
    if (!name.trim()) {
      setError(`Please enter a ${entityType} name.`);
      setStep(1);
      return;
    }

    if (scope === 'department' && !useSpecificMembers && !selectedDeptId) {
      setError('Please pick or create a department first.');
      return;
    }

    const visibility: VisibilityConfig =
      useSpecificMembers
        ? {
            mode: 'specific_members',
            departmentIds: [],
            years: [],
            hostelTypes: scope === 'hostel' ? [hostelTarget] : [],
            hostelBlockIds: scope === 'hostel' && hostelTarget !== 'day_scholar' ? selectedBlockIds : [],
            allowedUserIds,
            excludedUserIds,
          }
        : scope === 'universal'
          ? {
              mode: 'universal',
              departmentIds: [],
              years: [],
              hostelTypes: [],
              hostelBlockIds: [],
              allowedUserIds: [],
              excludedUserIds,
            }
          : scope === 'hostel'
            ? {
                mode: 'restricted',
                // Hostels are ALWAYS decoupled from department & year
                departmentIds: [],
                years: [],
                hostelTypes: [hostelTarget],
                hostelBlockIds: hostelTarget === 'day_scholar' ? [] : selectedBlockIds,
                allowedUserIds: [],
                excludedUserIds,
              }
            : {
                mode: 'restricted',
                departmentIds: selectedDeptId ? [selectedDeptId] : [],
                years: selectedYear === 'all' ? [] : [selectedYear],
                hostelTypes: [],
                hostelBlockIds: [],
                allowedUserIds: [],
                excludedUserIds,
              };

    const settings = {
      adminsOnly,
      slowModeSeconds,
      approveNewMembers,
      archived,
    };

    const validParentId =
      parentId && availableParentFolders.some((f) => f.id === parentId) ? parentId : null;

    if (entityType === 'folder') {
      const err = onSubmitFolder(
        {
          name: name.trim(),
          description,
          scope,
          parentId: validParentId,
          deptSection: scope === 'department' ? deptSection : undefined,
          visibility,
          settings,
        },
        preset?.editFolder?.id
      );
      if (err) {
        setError(err);
        return;
      }
    } else {
      const err = onSubmitGroup(
        {
          name: name.trim(),
          kind: groupKind,
          description,
          scope,
          parentId: validParentId,
          deptSection: scope === 'department' ? deptSection : undefined,
          visibility,
          settings,
        },
        preset?.editGroup?.id
      );
      if (err) {
        setError(err);
        return;
      }
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[92dvh] flex flex-col bg-[#12141B] border border-white/[0.1] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-base font-bold text-white">
              {isEditing
                ? `Edit ${entityType === 'folder' ? 'Folder' : 'Group'}`
                : `Create ${entityType === 'folder' ? 'Folder' : 'Group'}`}
            </h2>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              Step {step} of 3 ·{' '}
              {step === 1
                ? 'What & Name'
                : step === 2
                  ? 'Where should it go?'
                  : 'Audience & Details'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Stepper dots */}
        <div className="flex items-center gap-1.5 px-5 pt-3">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition ${
                s <= step ? 'bg-emerald-500' : 'bg-white/[0.08]'
              }`}
            />
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {step === 1 && (
            <>
              {/* Entity Toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                {(['group', 'folder'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={isEditing}
                    onClick={() => setEntityType(t)}
                    className={`min-h-[42px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition ${
                      entityType === t
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    } ${isEditing ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {t === 'group' ? (
                      <UsersThree size={17} weight={entityType === t ? 'fill' : 'regular'} />
                    ) : (
                      <FolderIcon size={17} weight={entityType === t ? 'fill' : 'regular'} />
                    )}
                    {t === 'group' ? 'Group' : 'Folder'}
                  </button>
                ))}
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  {entityType === 'folder' ? 'Folder Name' : 'Group Name'}
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleNext();
                    }
                  }}
                  placeholder={
                    entityType === 'folder'
                      ? 'e.g. Semester 4 Materials'
                      : 'e.g. Block A Announcements'
                  }
                  className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              {/* Group Kind Pills */}
              {entityType === 'group' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Group Format
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {GROUP_KINDS.map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setGroupKind(value)}
                        className={`min-h-[40px] rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          groupKind === value
                            ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                            : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Icon size={14} weight={groupKind === value ? 'fill' : 'regular'} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <div className="space-y-2.5">
              {(
                [
                  {
                    value: 'universal',
                    title: 'Universal',
                    desc: 'Visible to every student across campus.',
                    icon: Globe,
                    tint: 'text-teal-400 bg-teal-500/15 border-teal-500/25',
                  },
                  {
                    value: 'hostel',
                    title: 'Hostel',
                    desc: "Men's / Women's blocks or Day Scholars (decoupled from dept & year).",
                    icon: Bed,
                    tint: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
                  },
                  {
                    value: 'department',
                    title: 'Department',
                    desc: 'Scoped by department, year, and General / Core / Elective.',
                    icon: Buildings,
                    tint: 'text-blue-400 bg-blue-500/15 border-blue-500/25',
                  },
                ] as const
              ).map(({ value, title, desc, icon: Icon, tint }) => {
                const active = scope === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setScope(value);
                      setParentId('');
                    }}
                    className={`w-full text-left rounded-2xl p-3.5 border transition flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'bg-emerald-500/10 border-emerald-500/60'
                        : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.16]'
                    }`}
                  >
                    <div
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${tint}`}
                    >
                      <Icon size={20} weight={active ? 'fill' : 'regular'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white flex items-center justify-between">
                        {title}
                        {active && <Check size={16} weight="bold" className="text-emerald-400" />}
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">{desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {scope === 'universal' && (
                <div className="rounded-xl bg-teal-500/10 border border-teal-500/25 p-3 text-xs text-teal-200">
                  This {entityType} will be visible to all verified students on Campus Hub.
                </div>
              )}

              {scope === 'hostel' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Hostel Audience
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { value: 'mens', label: "Men's" },
                          { value: 'womens', label: "Women's" },
                          { value: 'day_scholar', label: 'Day Scholar' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setHostelTarget(opt.value);
                            setSelectedBlockIds([]);
                            setShowInlineBlock(false);
                          }}
                          className={`min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            hostelTarget === opt.value
                              ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {hostelTarget !== 'day_scholar' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium text-zinc-400">
                          {hostelTarget === 'mens' ? "Men's" : "Women's"} Hostel Block(s)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowInlineBlock((v) => !v)}
                          className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={13} weight="bold" />
                          Add Block
                        </button>
                      </div>

                      {showInlineBlock && (
                        <div className="mb-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={inlineBlockName}
                              onChange={(e) => setInlineBlockName(e.target.value)}
                              placeholder="e.g. Block A"
                              className="flex-1 min-h-[38px] rounded-lg bg-[#09090B] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                            />
                            <button
                              type="button"
                              onClick={handleInlineAddBlock}
                              className="min-h-[38px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                          {inlineBlockError && (
                            <p className="text-[11px] text-rose-400">{inlineBlockError}</p>
                          )}
                        </div>
                      )}

                      {blocksForTarget.length === 0 ? (
                        <p className="text-xs text-zinc-500 italic">
                          No blocks added for this hostel yet (applies to all{' '}
                          {hostelTarget === 'mens' ? "Men's" : "Women's"} hostellers if left empty).
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {blocksForTarget.map((b) => {
                            const active = selectedBlockIds.includes(b.id);
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => toggleBlock(b.id)}
                                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition cursor-pointer ${
                                  active
                                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                                    : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {b.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {scope === 'department' && (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-zinc-400">Department</label>
                      <button
                        type="button"
                        onClick={() => setShowInlineDept((v) => !v)}
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={13} weight="bold" />
                        Add Dept
                      </button>
                    </div>

                    {showInlineDept && (
                      <div className="mb-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={inlineDeptName}
                            onChange={(e) => setInlineDeptName(e.target.value)}
                            placeholder="e.g. Computer Science"
                            className="flex-1 min-h-[38px] rounded-lg bg-[#09090B] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                          />
                          <button
                            type="button"
                            onClick={handleInlineAddDept}
                            className="min-h-[38px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                        {inlineDeptError && (
                          <p className="text-[11px] text-rose-400">{inlineDeptError}</p>
                        )}
                      </div>
                    )}

                    {departments.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic">
                        No departments yet — click &ldquo;+ Add Dept&rdquo; above.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {departments.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setSelectedDeptId(d.id)}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition cursor-pointer ${
                              selectedDeptId === d.id
                                ? 'bg-blue-500/15 border-blue-500/60 text-blue-200'
                                : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {d.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Year */}
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Year</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(['all', 1, 2, 3, 4] as const).map((yr) => (
                        <button
                          key={String(yr)}
                          type="button"
                          onClick={() => setSelectedYear(yr)}
                          className={`min-h-[38px] rounded-lg text-xs font-semibold tabular-nums border transition cursor-pointer ${
                            selectedYear === yr
                              ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {yr === 'all' ? 'All' : `Yr ${yr}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section */}
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Location
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { value: 'general', label: 'General' },
                          { value: 'core', label: 'Core' },
                          { value: 'elective', label: 'Elective' },
                        ] as const
                      ).map((sec) => (
                        <button
                          key={sec.value}
                          type="button"
                          onClick={() => setDeptSection(sec.value)}
                          className={`min-h-[38px] rounded-lg text-xs font-semibold border transition cursor-pointer ${
                            deptSection === sec.value
                              ? 'bg-violet-500/15 border-violet-500/60 text-violet-200'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {sec.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Inside Folder dropdown */}
              {availableParentFolders.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Inside Folder (Optional)
                  </label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[#181B24] border border-white/[0.08] px-3 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                  >
                    <option value="">None (top-level)</option>
                    {availableParentFolders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Collapsed More Options */}
              <div className="border border-white/[0.08] rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-zinc-300 hover:bg-white/[0.03] cursor-pointer"
                >
                  <span>More options</span>
                  <CaretDown
                    size={14}
                    className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {moreOpen && (
                  <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-white/[0.06] text-xs">
                    <div>
                      <label className="block text-zinc-400 mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Short purpose for this space..."
                        className="w-full rounded-lg bg-[#09090B] border border-white/[0.08] p-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          { label: 'Only admins can send', checked: adminsOnly, set: setAdminsOnly },
                          {
                            label: 'Approve new members',
                            checked: approveNewMembers,
                            set: setApproveNewMembers,
                          },
                          {
                            label: 'Archive / Read-only',
                            checked: archived,
                            set: setArchived,
                          },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.label}
                          className="flex items-center justify-between text-zinc-300 cursor-pointer"
                        >
                          <span>{opt.label}</span>
                          <input
                            type="checkbox"
                            checked={opt.checked}
                            onChange={(e) => opt.set(e.target.checked)}
                            className="h-4 w-4 accent-emerald-500"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-zinc-300">Slow Mode (seconds)</span>
                      <input
                        type="number"
                        min={0}
                        max={3600}
                        value={slowModeSeconds}
                        onChange={(e) => setSlowModeSeconds(Math.max(0, Number(e.target.value) || 0))}
                        className="w-20 rounded-lg bg-[#09090B] border border-white/[0.08] px-2 py-1 text-right tabular-nums text-zinc-100"
                      />
                    </div>

                    <div className="pt-2 border-t border-white/[0.06] space-y-2">
                      <label className="flex items-center justify-between text-zinc-300 cursor-pointer">
                        <span>Specific Members only</span>
                        <input
                          type="checkbox"
                          checked={useSpecificMembers}
                          onChange={(e) => setUseSpecificMembers(e.target.checked)}
                          className="h-4 w-4 accent-emerald-500"
                        />
                      </label>
                      {studentUsers.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-zinc-400">
                            Allow / Exclude Overrides
                          </div>
                          <div className="max-h-28 overflow-y-auto space-y-1">
                            {studentUsers.map((stu) => {
                              const allowed = allowedUserIds.includes(stu.id);
                              const excluded = excludedUserIds.includes(stu.id);
                              return (
                                <div
                                  key={stu.id}
                                  className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-white/[0.02]"
                                >
                                  <span className="truncate text-zinc-300">{stu.name}</span>
                                  <div className="flex gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExcludedUserIds((p) => p.filter((x) => x !== stu.id));
                                        setAllowedUserIds((p) =>
                                          p.includes(stu.id)
                                            ? p.filter((x) => x !== stu.id)
                                            : [...p, stu.id]
                                        );
                                      }}
                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                        allowed
                                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                          : 'bg-white/[0.04] text-zinc-500'
                                      }`}
                                    >
                                      Allow
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAllowedUserIds((p) => p.filter((x) => x !== stu.id));
                                        setExcludedUserIds((p) =>
                                          p.includes(stu.id)
                                            ? p.filter((x) => x !== stu.id)
                                            : [...p, stu.id]
                                        );
                                      }}
                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                        excluded
                                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                          : 'bg-white/[0.04] text-zinc-500'
                                      }`}
                                    >
                                      Exclude
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-between gap-2 bg-[#0E1016]">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[42px] px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-400 cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              Next
              <ArrowRight size={14} weight="bold" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check size={14} weight="bold" />
              {isEditing ? 'Save Changes' : `Create ${entityType === 'folder' ? 'Folder' : 'Group'}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
