import { useMemo, useState } from 'react';
import {
  ArrowCounterClockwise,
  Bed,
  Buildings,
  Folder as FolderIcon,
  Globe,
  Plus,
  ShieldCheck,
  SignOut,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react';
import { AuthGate } from './components/AuthGate';
import {
  addDepartmentToState,
  addHostelBlockToState,
  clearCurrentUserOnly,
  loadStoreState,
  loginInState,
  registerStudentInState,
  resetWorkspaceKeepingAdmins,
  type StudentSignupPayload,
} from './store/campusStore';
import type { CampusStoreState, HostelType } from './types/campus';
import { canAccessFolder, canAccessGroup } from './utils/visibility';

export function App() {
  const [store, setStore] = useState<CampusStoreState>(() => loadStoreState());
  const [deptInput, setDeptInput] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [blockInput, setBlockInput] = useState('');
  const [blockType, setBlockType] = useState<HostelType>('mens');
  const [blockError, setBlockError] = useState<string | null>(null);

  const user = store.currentUser;

  const visibleFolders = useMemo(
    () => (user ? store.folders.filter((f) => canAccessFolder(user, f, store.folders)) : []),
    [user, store.folders]
  );

  const visibleGroups = useMemo(
    () => (user ? store.groups.filter((g) => canAccessGroup(user, g, store.folders)) : []),
    [user, store.groups, store.folders]
  );

  function handleLogin(email: string, password: string): string | undefined {
    const res = loginInState(store, email, password);
    if (res.error) return res.error;
    setStore(res.state);
    return undefined;
  }

  function handleSignup(payload: StudentSignupPayload): string | undefined {
    const res = registerStudentInState(store, payload);
    if (res.error) return res.error;
    setStore(res.state);
    return undefined;
  }

  function handleSignOut() {
    setStore((prev) => clearCurrentUserOnly(prev));
  }

  function handleResetWorkspace() {
    setStore(resetWorkspaceKeepingAdmins());
  }

  function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    setDeptError(null);
    const res = addDepartmentToState(store, deptInput);
    if (res.error) {
      setDeptError(res.error);
      return;
    }
    setStore(res.state);
    setDeptInput('');
  }

  function handleCreateBlock(e: React.FormEvent) {
    e.preventDefault();
    setBlockError(null);
    const res = addHostelBlockToState(store, blockInput, blockType);
    if (res.error) {
      setBlockError(res.error);
      return;
    }
    setStore(res.state);
    setBlockInput('');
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

  const userDept = user.departmentId
    ? store.departments.find((d) => d.id === user.departmentId)?.name ?? 'Unknown'
    : 'Not assigned';
  const userBlock = user.hostelBlockId
    ? store.hostelBlocks.find((b) => b.id === user.hostelBlockId)
    : null;

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-zinc-100 flex flex-col overflow-x-clip">
      {/* Frosted Glass Header */}
      <header className="sticky top-0 z-30 glass-bar border-b px-4 py-3">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Sparkle size={18} weight="fill" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">Campus Hub</div>
              <div className="text-[11px] text-zinc-400 truncate flex items-center gap-1.5">
                {user.role === 'admin' ? (
                  <>
                    <ShieldCheck size={12} weight="fill" className="text-emerald-400 shrink-0" />
                    <span>{user.adminTitle ?? 'Admin'}</span>
                  </>
                ) : (
                  <span>
                    {user.name} · {user.year ? `${user.year} Yr` : 'Student'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={handleResetWorkspace}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-zinc-300 flex items-center gap-1.5 cursor-pointer"
                title="Reset workspace to clean slate"
              >
                <ArrowCounterClockwise size={15} />
                <span className="hidden sm:inline">Reset Workspace</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/30 text-xs font-medium text-zinc-200 hover:text-rose-200 flex items-center gap-1.5 cursor-pointer transition"
            >
              <SignOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 space-y-6">
        {/* Clean-Slate Workspace Metrics */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bento-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Buildings size={15} className="text-blue-400" />
              Departments
            </div>
            <div className="text-2xl font-bold tabular-nums text-white">
              {store.departments.length}
            </div>
          </div>
          <div className="bento-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Bed size={15} className="text-amber-400" />
              Hostel Blocks
            </div>
            <div className="text-2xl font-bold tabular-nums text-white">
              {store.hostelBlocks.length}
            </div>
          </div>
          <div className="bento-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <FolderIcon size={15} className="text-violet-400" />
              Visible Folders
            </div>
            <div className="text-2xl font-bold tabular-nums text-white">
              {visibleFolders.length}
            </div>
          </div>
          <div className="bento-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <UsersThree size={15} className="text-emerald-400" />
              Visible Groups
            </div>
            <div className="text-2xl font-bold tabular-nums text-white">
              {visibleGroups.length}
            </div>
          </div>
        </section>

        {user.role === 'admin' ? (
          <section className="grid md:grid-cols-2 gap-4">
            {/* Admin: Create Departments */}
            <div className="bento-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400">
                  <Buildings size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Departments</h2>
                  <p className="text-xs text-zinc-400">
                    Created dynamically for Student Sign Up &amp; Groups
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateDepartment} className="flex gap-2">
                <input
                  type="text"
                  value={deptInput}
                  onChange={(e) => setDeptInput(e.target.value)}
                  placeholder="e.g. Computer Science"
                  className="flex-1 min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus size={16} weight="bold" />
                  Add
                </button>
              </form>
              {deptError && <p className="text-xs text-rose-400">{deptError}</p>}

              {store.departments.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">
                  Clean slate: 0 departments created yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {store.departments.map((d) => (
                    <span
                      key={d.id}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-zinc-200"
                    >
                      {d.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Admin: Create Hostel Blocks */}
            <div className="bento-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
                  <Bed size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Hostel Blocks</h2>
                  <p className="text-xs text-zinc-400">
                    Same block name (e.g. Block A) is allowed in both Men&apos;s &amp; Women&apos;s
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateBlock} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {(['mens', 'womens'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setBlockType(type)}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        blockType === type
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {type === 'mens' ? "Men's Hostel" : "Women's Hostel"}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={blockInput}
                    onChange={(e) => setBlockInput(e.target.value)}
                    placeholder="e.g. Block A"
                    className="flex-1 min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus size={16} weight="bold" />
                    Add
                  </button>
                </div>
              </form>
              {blockError && <p className="text-xs text-rose-400">{blockError}</p>}

              {store.hostelBlocks.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">
                  Clean slate: 0 hostel blocks created yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Men&apos;s
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {store.hostelBlocks
                        .filter((b) => b.hostelType === 'mens')
                        .map((b) => (
                          <span
                            key={b.id}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-zinc-200"
                          >
                            {b.name}
                          </span>
                        ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Women&apos;s
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {store.hostelBlocks
                        .filter((b) => b.hostelType === 'womens')
                        .map((b) => (
                          <span
                            key={b.id}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-zinc-200"
                          >
                            {b.name}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="bento-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-teal-500/15 border border-teal-500/25 flex items-center justify-center text-teal-400">
                <Globe size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Your Student Profile</h2>
                <p className="text-xs text-zinc-400">
                  Groups and folders are filtered strictly by these attributes
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                <div className="text-zinc-500 mb-0.5">Gender</div>
                <div className="font-medium text-zinc-200 capitalize">{user.gender ?? '—'}</div>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                <div className="text-zinc-500 mb-0.5">Department</div>
                <div className="font-medium text-zinc-200 truncate">{userDept}</div>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                <div className="text-zinc-500 mb-0.5">Year</div>
                <div className="font-medium text-zinc-200 tabular-nums">
                  {user.year ? `${user.year} Year` : '—'}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                <div className="text-zinc-500 mb-0.5">Residence</div>
                <div className="font-medium text-zinc-200 truncate">
                  {user.residence === 'day_scholar'
                    ? 'Day Scholar'
                    : userBlock
                      ? `${userBlock.hostelType === 'mens' ? "Men's" : "Women's"} · ${userBlock.name}`
                      : user.hostelType === 'mens'
                        ? "Men's Hostel (No block)"
                        : "Women's Hostel (No block)"}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
