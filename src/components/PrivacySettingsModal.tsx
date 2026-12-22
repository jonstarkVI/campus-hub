import { ShieldCheck, X } from '@phosphor-icons/react';
import type { DisappearingTimer, PrivacySettings, User } from '../types/campus';

interface PrivacySettingsModalProps {
  open: boolean;
  privacy: PrivacySettings;
  users: User[];
  onClose: () => void;
  onUpdate: (patch: Partial<PrivacySettings>) => void;
  onUnblock: (userId: string) => void;
}

export function PrivacySettingsModal({
  open,
  privacy,
  users,
  onClose,
  onUpdate,
  onUnblock,
}: PrivacySettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-5 space-y-4 shadow-2xl animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={19} weight="fill" className="text-emerald-400" />
            <h2 className="text-base font-bold text-white">Privacy Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 cursor-pointer">
            <div>
              <div className="font-semibold text-white">Read Receipts</div>
              <div className="text-[11px] text-zinc-400">
                Show blue checks when you read messages
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.readReceipts}
              onChange={(e) => onUpdate({ readReceipts: e.target.checked })}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 space-y-1.5">
            <div className="font-semibold text-white">Last Seen</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['everyone', 'campus', 'nobody'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onUpdate({ lastSeen: opt })}
                  className={`min-h-[36px] rounded-lg font-semibold capitalize border cursor-pointer ${
                    privacy.lastSeen === opt
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-white/[0.02] border-white/[0.06] text-zinc-400'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 space-y-1.5">
            <div className="font-semibold text-white">Default Disappearing Timer</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['off', '24h', '7d', '90d'] as DisappearingTimer[]).map((timer) => (
                <button
                  key={timer}
                  type="button"
                  onClick={() => onUpdate({ defaultDisappearingTimer: timer })}
                  className={`min-h-[36px] rounded-lg font-semibold uppercase border cursor-pointer ${
                    privacy.defaultDisappearingTimer === timer
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-white/[0.02] border-white/[0.06] text-zinc-400'
                  }`}
                >
                  {timer}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 space-y-2">
            <div className="font-semibold text-white">
              Blocked Contacts ({privacy.blockedUserIds.length})
            </div>
            {privacy.blockedUserIds.length === 0 ? (
              <p className="text-[11px] text-zinc-500 italic">No blocked contacts.</p>
            ) : (
              <div className="space-y-1.5">
                {privacy.blockedUserIds.map((bid) => {
                  const u = users.find((x) => x.id === bid);
                  return (
                    <div
                      key={bid}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5"
                    >
                      <span className="text-zinc-200 truncate">{u?.name ?? bid}</span>
                      <button
                        type="button"
                        onClick={() => onUnblock(bid)}
                        className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                      >
                        Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
