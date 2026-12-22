import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EnvelopeSimple,
  FileText,
  Folder as FolderIcon,
  MagnifyingGlass,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import type { Folder, Group } from '../types/campus';

interface SearchSheetProps {
  open: boolean;
  folders: Folder[];
  groups: Group[];
  onClose: () => void;
  onSelectFolder: (folder: Folder) => void;
  onSelectGroup: (group: Group) => void;
  onMessageAdmin: (prefillSubject: string) => void;
}

interface SearchResultItem {
  key: string;
  category: 'Folders' | 'Rooms' | 'Files';
  id: string;
  name: string;
  meta: string;
  folder?: Folder;
  group?: Group;
}

export function SearchSheet({
  open,
  folders,
  groups,
  onClose,
  onSelectFolder,
  onSelectGroup,
  onMessageAdmin,
}: SearchSheetProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  const q = query.trim().toLowerCase();

  const groupedResults = useMemo(() => {
    const matchedFolders = folders
      .filter((f) => !q || f.name.toLowerCase().includes(q) || f.scope.includes(q))
      .map<SearchResultItem>((f) => ({
        key: `folder:${f.id}`,
        category: 'Folders',
        id: f.id,
        name: f.name,
        meta: f.scope,
        folder: f,
      }));

    const matchedRooms = groups
      .filter(
        (g) =>
          g.kind !== 'files' &&
          (!q || g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q))
      )
      .map<SearchResultItem>((g) => ({
        key: `room:${g.id}`,
        category: 'Rooms',
        id: g.id,
        name: g.name,
        meta: g.scope,
        group: g,
      }));

    const matchedFiles = groups
      .filter(
        (g) =>
          g.kind === 'files' &&
          (!q || g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q))
      )
      .map<SearchResultItem>((g) => ({
        key: `file:${g.id}`,
        category: 'Files',
        id: g.id,
        name: g.name,
        meta: g.scope,
        group: g,
      }));

    return { matchedFolders, matchedRooms, matchedFiles };
  }, [folders, groups, q]);

  const flatResults = useMemo(
    () => [
      ...groupedResults.matchedFolders,
      ...groupedResults.matchedRooms,
      ...groupedResults.matchedFiles,
    ],
    [groupedResults]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function activateItem(item: SearchResultItem) {
    if (item.folder) onSelectFolder(item.folder);
    else if (item.group) onSelectGroup(item.group);
    onClose();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (flatResults.length === 0 ? 0 : (i + 1) % flatResults.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) =>
        flatResults.length === 0 ? 0 : (i - 1 + flatResults.length) % flatResults.length
      );
    } else if (e.key === 'Enter' && flatResults[activeIndex]) {
      e.preventDefault();
      activateItem(flatResults[activeIndex]);
    }
  }

  if (!open) return null;

  const sections: { label: 'Folders' | 'Rooms' | 'Files'; items: SearchResultItem[] }[] = [
    { label: 'Folders', items: groupedResults.matchedFolders },
    { label: 'Rooms', items: groupedResults.matchedRooms },
    { label: 'Files', items: groupedResults.matchedFiles },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-3 sm:pt-16"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[82dvh] flex flex-col rounded-2xl bg-[#12141B] border border-white/[0.1] shadow-2xl overflow-hidden animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.08]">
          <MagnifyingGlass size={18} className="text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search folders, rooms & files..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {flatResults.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-3">
              <p className="text-xs text-zinc-400">
                No matching folders, rooms, or files found{query ? ` for "${query}"` : ''}.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessageAdmin(query ? `Looking for: ${query}` : 'Need help finding a group');
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-semibold text-emerald-300 inline-flex items-center gap-2 cursor-pointer"
              >
                <EnvelopeSimple size={15} weight="fill" />
                Message Admin{query ? ` about "${query}"` : ''}
              </button>
            </div>
          ) : (
            sections.map(({ label, items }) => {
              if (items.length === 0) return null;
              return (
                <div key={label} className="space-y-1">
                  <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {label}
                  </div>
                  {items.map((item) => {
                    const globalIdx = flatResults.findIndex((r) => r.key === item.key);
                    const selected = globalIdx === activeIndex;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onMouseEnter={() => setActiveIndex(globalIdx)}
                        onClick={() => activateItem(item)}
                        className={`w-full min-h-[46px] flex items-center gap-3 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                          selected
                            ? 'bg-emerald-500/15 text-emerald-200'
                            : 'text-zinc-200 hover:bg-white/[0.04]'
                        }`}
                      >
                        {label === 'Folders' ? (
                          <FolderIcon size={17} weight="fill" className="text-violet-400 shrink-0" />
                        ) : label === 'Files' ? (
                          <FileText size={17} weight="fill" className="text-amber-400 shrink-0" />
                        ) : (
                          <UsersThree size={17} weight="fill" className="text-emerald-400 shrink-0" />
                        )}
                        <span className="text-xs font-semibold truncate flex-1">{item.name}</span>
                        <span className="text-[10px] uppercase text-zinc-500 shrink-0">
                          {item.meta}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-white/[0.06] text-[10px] text-zinc-500">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
