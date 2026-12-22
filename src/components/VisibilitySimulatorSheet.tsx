import { useMemo, useState } from 'react';
import {
  CheckCircle,
  Eye,
  EyeSlash,
  Folder as FolderIcon,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import type {
  Department,
  Folder,
  Gender,
  Group,
  HostelBlock,
  ResidenceType,
  User,
} from '../types/campus';
import { canAccessFolder, canAccessGroup } from '../utils/visibility';

interface VisibilitySimulatorSheetProps {
  open: boolean;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  folders: Folder[];
  groups: Group[];
  users: User[];
  onClose: () => void;
}

export function VisibilitySimulatorSheet({
  open,
  departments,
  hostelBlocks,
  folders,
  groups,
  users,
  onClose,
}: VisibilitySimulatorSheetProps) {
  const [mode, setMode] = useState<'custom' | 'student'>('custom');
  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  const [gender, setGender] = useState<Gender>('male');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [year, setYear] = useState<1 | 2 | 3 | 4>(1);
  const [residence, setResidence] = useState<ResidenceType>('hostel');
  const [hostelBlockId, setHostelBlockId] = useState<string>('');

  const filteredBlocks = useMemo(() => {
    const target = gender === 'male' ? 'mens' : 'womens';
    return hostelBlocks.filter((b) => b.hostelType === target);
  }, [hostelBlocks, gender]);

  const simulatedUser: User | null = useMemo(() => {
    if (mode === 'student') {
      return students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null;
    }
    const targetType = gender === 'male' ? 'mens' : 'womens';
    const validBlock =
      residence === 'hostel' && filteredBlocks.some((b) => b.id === hostelBlockId)
        ? hostelBlockId
        : null;
    return {
      id: '__sim_student__',
      name: 'Simulated Student',
      email: 'sim@university.edu',
      password: '',
      role: 'student',
      gender,
      departmentId: departmentId || null,
      year,
      residence,
      hostelType: residence === 'hostel' ? targetType : null,
      hostelBlockId: validBlock,
      createdAt: '',
    };
  }, [mode, students, selectedStudentId, gender, departmentId, year, residence, hostelBlockId, filteredBlocks]);

  const visibleFolders = useMemo(
    () => (simulatedUser ? folders.filter((f) => canAccessFolder(simulatedUser, f, folders)) : []),
    [simulatedUser, folders]
  );
  const visibleGroups = useMemo(
    () => (simulatedUser ? groups.filter((g) => canAccessGroup(simulatedUser, g, folders)) : []),
    [simulatedUser, groups, folders]
  );
  const hiddenGroups = useMemo(
    () => groups.filter((g) => !visibleGroups.some((vg) => vg.id === g.id)),
    [groups, visibleGroups]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-[#12141B] border border-white/[0.1] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Eye size={18} weight="fill" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Test Visibility</h2>
              <p className="text-[11px] text-zinc-400">
                Simulate exactly what any student can see
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === 'custom'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Custom Profile
            </button>
            <button
              type="button"
              onClick={() => setMode('student')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === 'student'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Specific Student ({students.length})
            </button>
          </div>

          {mode === 'student' ? (
            students.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] p-4 text-xs text-zinc-400 text-center">
                No student accounts signed up yet. Switch to Custom Profile to simulate.
              </div>
            ) : (
              <select
                value={selectedStudentId || students[0]?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#181B24] border border-white/[0.08] px-3 text-sm text-zinc-100"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.email})
                  </option>
                ))}
              </select>
            )
          ) : (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Gender</label>
                <div className="grid grid-cols-2 gap-1">
                  {(['male', 'female'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGender(g);
                        setHostelBlockId('');
                      }}
                      className={`min-h-[36px] rounded-lg font-semibold border cursor-pointer ${
                        gender === g
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      {g === 'male' ? 'Male' : 'Female'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Year</label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="w-full min-h-[36px] rounded-lg bg-[#181B24] border border-white/[0.08] px-2.5 text-zinc-100"
                >
                  <option value={1}>1st Year</option>
                  <option value={2}>2nd Year</option>
                  <option value={3}>3rd Year</option>
                  <option value={4}>4th Year</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full min-h-[36px] rounded-lg bg-[#181B24] border border-white/[0.08] px-2.5 text-zinc-100"
                >
                  <option value="">None</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Residence</label>
                <select
                  value={residence}
                  onChange={(e) => {
                    setResidence(e.target.value as ResidenceType);
                    setHostelBlockId('');
                  }}
                  className="w-full min-h-[36px] rounded-lg bg-[#181B24] border border-white/[0.08] px-2.5 text-zinc-100"
                >
                  <option value="hostel">Hostel</option>
                  <option value="day_scholar">Day Scholar</option>
                </select>
              </div>
              {residence === 'hostel' && (
                <div className="col-span-2">
                  <label className="block text-zinc-400 mb-1">
                    {gender === 'male' ? "Men's" : "Women's"} Hostel Block
                  </label>
                  <select
                    value={hostelBlockId}
                    onChange={(e) => setHostelBlockId(e.target.value)}
                    className="w-full min-h-[36px] rounded-lg bg-[#181B24] border border-white/[0.08] px-2.5 text-zinc-100"
                  >
                    <option value="">Any / No block selected</option>
                    {filteredBlocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Results Summary */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08]">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3">
              <div className="text-[11px] text-emerald-300 flex items-center gap-1">
                <CheckCircle size={13} weight="fill" />
                Visible
              </div>
              <div className="text-lg font-bold tabular-nums text-white mt-0.5">
                {visibleGroups.length} groups · {visibleFolders.length} folders
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <EyeSlash size={13} />
                Hidden
              </div>
              <div className="text-lg font-bold tabular-nums text-zinc-300 mt-0.5">
                {hiddenGroups.length} groups
              </div>
            </div>
          </div>

          {/* Visible List */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Can Access
            </div>
            {visibleFolders.length === 0 && visibleGroups.length === 0 ? (
              <p className="text-xs text-zinc-500 italic">
                Nothing visible to this profile yet.
              </p>
            ) : (
              <div className="space-y-1.5">
                {visibleFolders.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center gap-2 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-xs text-zinc-200"
                  >
                    <FolderIcon size={14} className="text-violet-400 shrink-0" />
                    <span className="truncate font-medium">{f.name}</span>
                    <span className="ml-auto text-[10px] uppercase text-zinc-500">{f.scope}</span>
                  </div>
                ))}
                {visibleGroups.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center gap-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-100"
                  >
                    <UsersThree size={14} className="text-emerald-400 shrink-0" />
                    <span className="truncate font-medium">{g.name}</span>
                    <span className="ml-auto text-[10px] uppercase text-emerald-400/70">
                      {g.scope}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
