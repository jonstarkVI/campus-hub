import {
  ArrowCounterClockwise,
  DeviceMobile,
  EnvelopeSimple,
  Folders,
  Info,
  ShieldCheck,
  SignOut,
  X,
} from '@phosphor-icons/react';
import type { Department, HostelBlock, User } from '../types/campus';

interface ProfileMenuSheetProps {
  open: boolean;
  user: User;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  hideMobileView?: boolean;
  onClose: () => void;
  onManageGroups: () => void;
  onAdminConsole: () => void;
  onMessageAdmin: () => void;
  onPrivacySettings: () => void;
  onWhySwitch: () => void;
  onToggleMobileView: () => void;
  onResetWorkspace: () => void;
  onSignOut: () => void;
}

export function ProfileMenuSheet({
  open,
  user,
  departments,
  hostelBlocks,
  hideMobileView,
  onClose,
  onManageGroups,
  onAdminConsole,
  onMessageAdmin,
  onPrivacySettings,
  onWhySwitch,
  onToggleMobileView,
  onResetWorkspace,
  onSignOut,
}: ProfileMenuSheetProps) {
  if (!open) return null;

  const deptName = user.departmentId
    ? departments.find((d) => d.id === user.departmentId)?.name ?? 'Unknown'
    : 'Not assigned';
  const block = user.hostelBlockId
    ? hostelBlocks.find((b) => b.id === user.hostelBlockId)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start sm:justify-end bg-black/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:w-80 rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-4 space-y-3 shadow-2xl animate-fade-slide-up sm:mt-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* User Card */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">{user.name}</div>
            <div className="text-[11px] text-zinc-400 truncate">{user.email}</div>
            <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
              {user.role === 'admin' ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                  {user.adminTitle ?? 'Admin'}
                </span>
              ) : (
                <>
                  {user.gender && (
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 capitalize">
                      {user.gender}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300">
                    {deptName}
                  </span>
                  {user.year && (
                    <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 tabular-nums">
                      Yr {user.year}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                    {user.residence === 'day_scholar'
                      ? 'Day Scholar'
                      : block
                        ? `${block.hostelType === 'mens' ? "Men's" : "Women's"} · ${block.name}`
                        : 'Hostel'}
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Actions */}
        <div className="space-y-1 text-xs">
          {user.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onManageGroups();
                  onClose();
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
              >
                <Folders size={16} className="text-emerald-400" />
                Manage Groups
              </button>
              <button
                type="button"
                onClick={() => {
                  onAdminConsole();
                  onClose();
                }}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
              >
                <ShieldCheck size={16} className="text-emerald-400" />
                Admin Console
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              onMessageAdmin();
              onClose();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
          >
            <EnvelopeSimple size={16} className="text-teal-400" />
            Message Admin
          </button>

          <button
            type="button"
            onClick={() => {
              onPrivacySettings();
              onClose();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
          >
            <ShieldCheck size={16} className="text-emerald-400" />
            Privacy Settings
          </button>

          <button
            type="button"
            onClick={() => {
              onWhySwitch();
              onClose();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 flex items-center gap-2.5 cursor-pointer"
          >
            <Info size={16} className="text-blue-400" />
            Why Switch?
          </button>

          {!hideMobileView && (
            <button
              type="button"
              onClick={() => {
                onToggleMobileView();
                onClose();
              }}
              className="hidden md:flex w-full min-h-[42px] px-3 rounded-xl hover:bg-white/[0.05] text-zinc-200 items-center gap-2.5 cursor-pointer"
            >
              <DeviceMobile size={16} className="text-violet-400" />
              Mobile View
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onResetWorkspace();
              onClose();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl hover:bg-amber-500/10 text-amber-300 flex items-center gap-2.5 cursor-pointer"
          >
            <ArrowCounterClockwise size={16} />
            Reset Demo Data
          </button>

          <button
            type="button"
            onClick={() => {
              onSignOut();
              onClose();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/10 text-rose-300 flex items-center gap-2.5 cursor-pointer"
          >
            <SignOut size={16} />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
