import { useEffect, useState } from 'react';
import { EnvelopeSimple, PaperPlaneRight, X } from '@phosphor-icons/react';

interface MessageAdminModalProps {
  open: boolean;
  initialSubject?: string;
  onClose: () => void;
  onSubmit: (subject: string, body: string) => string | undefined;
}

export function MessageAdminModal({
  open,
  initialSubject = '',
  onClose,
  onSubmit,
}: MessageAdminModalProps) {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubject(initialSubject);
    setBody('');
    setError(null);
    setSent(false);
  }, [open, initialSubject]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = onSubmit(subject, body);
    if (err) {
      setError(err);
      return;
    }
    setSent(true);
  }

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
            <EnvelopeSimple size={19} weight="fill" className="text-emerald-400" />
            <h2 className="text-base font-bold text-white">Message Admin</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {sent ? (
          <div className="py-5 text-center space-y-3">
            <p className="text-sm font-semibold text-emerald-300">
              Query sent to the Admin Console!
            </p>
            <p className="text-xs text-zinc-400">
              Admins will review it in Queries / Mail.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Missing Elective Group"
                className="w-full min-h-[42px] rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 text-sm text-white focus:outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe what you need help with..."
                className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] p-3 text-sm text-white focus:outline-none focus:border-emerald-500/60"
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <a
                href={`mailto:admin@university.edu?subject=${encodeURIComponent(subject || 'Campus Hub Query')}&body=${encodeURIComponent(body)}`}
                className="text-xs font-medium text-zinc-400 hover:text-emerald-300 underline underline-offset-2"
              >
                Open in Mail app
              </a>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PaperPlaneRight size={14} weight="fill" />
                Send Query
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
