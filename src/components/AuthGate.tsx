import { useEffect, useMemo, useState } from 'react';
import {
  Buildings,
  Bed,
  EnvelopeSimple,
  GraduationCap,
  LockKey,
  ShieldCheck,
  SignIn,
  Sparkle,
  User as UserIcon,
  UserPlus,
} from '@phosphor-icons/react';
import type {
  Department,
  Gender,
  HostelBlock,
  ResidenceType,
  User,
} from '../types/campus';
import { BUILT_IN_ADMINS, DEMO_STUDENTS, type StudentSignupPayload } from '../store/campusStore';

interface AuthGateProps {
  departments: Department[];
  hostelBlocks: HostelBlock[];
  users: User[];
  onLogin: (email: string, password: string) => string | undefined;
  onSignup: (payload: StudentSignupPayload) => string | undefined;
}

export function AuthGate({
  departments,
  hostelBlocks,
  users,
  onLogin,
  onSignup,
}: AuthGateProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState<string | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [departmentId, setDepartmentId] = useState<string>(departments[0]?.id ?? '');
  const [year, setYear] = useState<1 | 2 | 3 | 4>(1);
  const [residence, setResidence] = useState<ResidenceType>('hostel');
  const [hostelBlockId, setHostelBlockId] = useState<string>('');

  const targetHostelType = gender === 'male' ? 'mens' : 'womens';

  const filteredBlocks = useMemo(
    () => hostelBlocks.filter((b) => b.hostelType === targetHostelType),
    [hostelBlocks, targetHostelType]
  );

  // Keep selected department valid if list changes
  useEffect(() => {
    if (departments.length === 0) {
      setDepartmentId('');
    } else if (!departments.some((d) => d.id === departmentId)) {
      setDepartmentId(departments[0].id);
    }
  }, [departments, departmentId]);

  // Reset / sync hostelBlockId when gender or hostelBlocks change
  useEffect(() => {
    if (residence !== 'hostel' || filteredBlocks.length === 0) {
      setHostelBlockId('');
    } else if (!filteredBlocks.some((b) => b.id === hostelBlockId)) {
      setHostelBlockId(filteredBlocks[0].id);
    }
  }, [residence, filteredBlocks, hostelBlockId]);

  const registeredStudents = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  function handleQuickFill(account: User) {
    setTab('login');
    setLoginEmail(account.email);
    setLoginPassword(account.password);
    setError(null);
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = onLogin(loginEmail, loginPassword);
    if (err) setError(err);
  }

  function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = onSignup({
      name,
      email,
      password,
      gender,
      departmentId: departmentId || null,
      year,
      residence,
      hostelBlockId: residence === 'hostel' && hostelBlockId ? hostelBlockId : null,
    });
    if (err) setError(err);
  }

  const genderHostelLabel = gender === 'male' ? "Men's" : "Women's";

  return (
    <div className="min-h-[100dvh] w-full bg-[#111b21] text-[#e9edef] flex flex-col items-center justify-center px-4 py-8 overflow-x-clip">
      <div className="w-full max-w-md animate-fade-slide-up">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-2xl bg-[#00a884]/20 border border-[#00a884]/40 flex items-center justify-center text-[#00a884] shrink-0">
            <Sparkle size={22} weight="fill" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#e9edef]">Campus Hub</h1>
            <p className="text-xs text-[#8696a0]">
              Verified university spaces, channels &amp; campus life
            </p>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-[#202c33] border border-[#222d34] rounded-2xl p-5 sm:p-6 shadow-2xl">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#111b21] border border-[#222d34] mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                tab === 'login'
                  ? 'bg-[#00a884] text-[#111b21] shadow-sm'
                  : 'text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              <SignIn size={18} weight={tab === 'login' ? 'fill' : 'regular'} />
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                tab === 'signup'
                  ? 'bg-[#00a884] text-[#111b21] shadow-sm'
                  : 'text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              <UserPlus size={18} weight={tab === 'signup' ? 'fill' : 'regular'} />
              Sign Up
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  University Email
                </label>
                <div className="relative">
                  <EnvelopeSimple
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                  />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-10 pr-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <LockKey
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                  />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-10 pr-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-semibold text-sm transition cursor-pointer"
              >
                Sign In to Campus Hub
              </button>

              {/* Quick-fill Admin Team Chips */}
              <div className="pt-3 border-t border-white/[0.08]">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                  <ShieldCheck size={14} weight="fill" className="text-emerald-400" />
                  Admin Team Quick-Fill
                </div>
                <div className="flex flex-wrap gap-2">
                  {BUILT_IN_ADMINS.map((admin) => (
                    <button
                      key={admin.id}
                      type="button"
                      onClick={() => handleQuickFill(admin)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/40 text-xs font-medium text-zinc-200 transition cursor-pointer text-left"
                    >
                      {admin.adminTitle}
                    </button>
                  ))}
                </div>
              </div>

              {registeredStudents.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8696A0] mb-2">
                    Demo Student Quick-Fill (Student@1234)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {registeredStudents.map((stu) => {
                      const isDemo = DEMO_STUDENTS.some((d) => d.id === stu.id);
                      const dept = stu.departmentId
                        ? departments.find((d) => d.id === stu.departmentId)?.name
                        : undefined;
                      const blk = stu.hostelBlockId
                        ? hostelBlocks.find((b) => b.id === stu.hostelBlockId)
                        : undefined;
                      const tag = isDemo
                        ? `${stu.name} · ${dept ?? ''} Yr${stu.year ?? ''} · ${
                            blk ? `${blk.hostelType === 'mens' ? "M" : "W"} ${blk.name.replace('Block ', '')}` : 'DS'
                          }`
                        : stu.name;
                      return (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => handleQuickFill(stu)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#111B21] hover:bg-[#103529] border border-[#222D34] hover:border-[#21C063]/40 text-xs text-[#E9EDEF] transition cursor-pointer"
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                  />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-10 pr-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  University Email
                </label>
                <div className="relative">
                  <EnvelopeSimple
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-10 pr-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <LockKey
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.04] border border-white/[0.08] pl-10 pr-3.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              {/* Gender */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Gender
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`min-h-[44px] rounded-xl text-sm font-medium border transition cursor-pointer ${
                        gender === g
                          ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {g === 'male' ? 'Male' : 'Female'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Department */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-1.5">
                  <Buildings size={14} className="text-blue-400" />
                  Department
                </label>
                {departments.length === 0 ? (
                  <div className="min-h-[44px] rounded-xl bg-white/[0.02] border border-dashed border-white/[0.12] px-3.5 py-2.5 text-xs text-zinc-400 flex items-center">
                    No departments created by admin yet
                  </div>
                ) : (
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#181B24] border border-white/[0.08] px-3.5 text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Year */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-1.5">
                  <GraduationCap size={14} className="text-violet-400" />
                  Year
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {([1, 2, 3, 4] as const).map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setYear(y)}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold tabular-nums border transition cursor-pointer ${
                        year === y
                          ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {y === 1 ? '1st' : y === 2 ? '2nd' : y === 3 ? '3rd' : '4th'} Yr
                    </button>
                  ))}
                </div>
              </div>

              {/* Residence */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-1.5">
                  <Bed size={14} className="text-amber-400" />
                  Residence
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResidence('hostel')}
                    className={`min-h-[44px] rounded-xl text-sm font-medium border transition cursor-pointer ${
                      residence === 'hostel'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Hostel
                  </button>
                  <button
                    type="button"
                    onClick={() => setResidence('day_scholar')}
                    className={`min-h-[44px] rounded-xl text-sm font-medium border transition cursor-pointer ${
                      residence === 'day_scholar'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Day Scholar
                  </button>
                </div>
              </div>

              {/* Hostel Block (filtered by gender -> mens/womens) */}
              {residence === 'hostel' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    {genderHostelLabel} Hostel Block
                  </label>
                  {filteredBlocks.length === 0 ? (
                    <div className="min-h-[44px] rounded-xl bg-white/[0.02] border border-dashed border-white/[0.12] px-3.5 py-2.5 text-xs text-zinc-400 flex items-center">
                      No {genderHostelLabel} hostel blocks added by admin yet
                    </div>
                  ) : (
                    <select
                      value={hostelBlockId}
                      onChange={(e) => setHostelBlockId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#181B24] border border-white/[0.08] px-3.5 text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                    >
                      {filteredBlocks.map((block) => (
                        <option key={block.id} value={block.id}>
                          {block.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-semibold text-sm transition cursor-pointer"
              >
                Create Student Account
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
