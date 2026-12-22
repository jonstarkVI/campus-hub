import { CheckCircle, X, XCircle } from '@phosphor-icons/react';

interface WhySwitchModalProps {
  open: boolean;
  onClose: () => void;
}

const ROWS = [
  {
    feature: 'Structured Discovery',
    wa: 'Dozens of unorganized invite links',
    hub: 'Auto-sorted Universal, Dept, Hostel & Subjects',
  },
  {
    feature: 'Privacy & Access',
    wa: 'Anyone with a link can join & scrape numbers',
    hub: 'Verified @university.edu + strict visibility engine',
  },
  {
    feature: 'Hostel & Dept Separation',
    wa: 'Wrong-block spam & cross-year clutter',
    hub: 'Independent Men’s/Women’s Block IDs + Year scoping',
  },
  {
    feature: 'Governance & Audit Trail',
    wa: 'No accountability when admins change settings',
    hub: 'Multi-admin Console with full before → after Audit Log',
  },
];

export function WhySwitchModal({ open, onClose }: WhySwitchModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#12141B] border border-white/[0.1] p-5 space-y-4 shadow-2xl animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Why Switch?</h2>
            <p className="text-xs text-zinc-400">WhatsApp Groups vs. Campus Hub</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-2.5">
          {ROWS.map((row) => (
            <div
              key={row.feature}
              className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-1.5"
            >
              <div className="text-xs font-bold text-white">{row.feature}</div>
              <div className="grid sm:grid-cols-2 gap-1.5 text-[11px]">
                <div className="flex items-start gap-1.5 text-zinc-400">
                  <XCircle size={14} className="text-rose-400 shrink-0 mt-0.5" />
                  <span>{row.wa}</span>
                </div>
                <div className="flex items-start gap-1.5 text-emerald-200">
                  <CheckCircle size={14} weight="fill" className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>{row.hub}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
