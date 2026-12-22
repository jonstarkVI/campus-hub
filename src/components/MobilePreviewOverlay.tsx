import { useEffect, useState } from 'react';
import { DeviceMobile, X } from '@phosphor-icons/react';

interface MobilePreviewOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function MobilePreviewOverlay({ open, onClose }: MobilePreviewOverlayProps) {
  const [size, setSize] = useState<'390x844' | '360x800'>('390x844');

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const width = size === '390x844' ? 390 : 360;
  const maxHeight = size === '390x844' ? 844 : 800;
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  const src = `${window.location.pathname}?preview=mobile${hash}`;

  return (
    <div
      className="hidden md:flex fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Controls */}
        <div className="flex items-center gap-2 bg-[#12141B] border border-white/[0.1] rounded-xl px-3 py-1.5 text-xs">
          <DeviceMobile size={15} className="text-emerald-400" />
          <button
            type="button"
            onClick={() => setSize('390x844')}
            className={`px-2 py-1 rounded-lg font-semibold tabular-nums cursor-pointer ${
              size === '390x844'
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            390×844
          </button>
          <button
            type="button"
            onClick={() => setSize('360x800')}
            className={`px-2 py-1 rounded-lg font-semibold tabular-nums cursor-pointer ${
              size === '360x800'
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            360×800
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-zinc-200 hover:text-rose-200 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <X size={13} />
            Exit Mobile View
          </button>
        </div>

        {/* Phone Frame */}
        <div
          style={{ width, height: `min(${maxHeight}px, calc(100vh - 5rem))` }}
          className="rounded-[2.25rem] border-[6px] border-zinc-800 bg-[#09090B] shadow-2xl overflow-hidden flex flex-col"
        >
          <iframe
            key={size}
            src={src}
            title="Campus Hub Mobile View"
            className="flex-1 w-full bg-[#09090B]"
          />
        </div>
      </div>
    </div>
  );
}
