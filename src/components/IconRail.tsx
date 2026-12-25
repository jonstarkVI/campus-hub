import {
  ChatCircleText,
  ChatsCircle,
  DeviceMobile,
  Folders,
  ShieldCheck,
  UsersThree,
} from '@phosphor-icons/react';
import type { User } from '../types/campus';

export type ShellSection = 'chats' | 'spaces' | 'dms' | 'manage' | 'console';

interface IconRailProps {
  user: User;
  activeSection: ShellSection;
  totalUnreadCount: number;
  unreadDmCount: number;
  unreadQueryCount: number;
  hideMobileView?: boolean;
  onSelect: (section: ShellSection) => void;
  onOpenMobileView: () => void;
  onOpenProfile: () => void;
}

export function IconRail({
  user,
  activeSection,
  totalUnreadCount,
  unreadDmCount,
  unreadQueryCount,
  hideMobileView,
  onSelect,
  onOpenMobileView,
  onOpenProfile,
}: IconRailProps) {
  const isAdmin = user.role === 'admin';

  function RailButton({
    section,
    label,
    icon: Icon,
    badge,
  }: {
    section: ShellSection;
    label: string;
    icon: typeof ChatCircleText;
    badge?: number;
  }) {
    const active = activeSection === section;
    return (
      <button
        type="button"
        onClick={() => onSelect(section)}
        title={label}
        aria-label={label}
        className={`relative group h-10 w-10 rounded-full flex items-center justify-center transition cursor-pointer ${
          active
            ? 'bg-[#2a3942] text-[#00a884]'
            : 'text-[#8696a0] hover:bg-[#2a3942]/70 hover:text-[#e9edef]'
        }`}
      >
        <Icon size={22} weight={active ? 'fill' : 'regular'} />
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#00a884] text-[#111b21] text-[10px] font-bold flex items-center justify-center tabular-nums">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </button>
    );
  }

  return (
    <aside className="hidden md:flex flex-col items-center justify-between w-16 shrink-0 h-[100dvh] bg-[#202c33] border-r border-[#222d34] py-3">
      <div className="flex flex-col items-center gap-2">
        <RailButton
          section="chats"
          label="Chats"
          icon={ChatCircleText}
          badge={totalUnreadCount}
        />
        <RailButton section="spaces" label="Spaces (Communities)" icon={UsersThree} />
        <RailButton section="dms" label="DMs" icon={ChatsCircle} badge={unreadDmCount} />

        {isAdmin && (
          <>
            <div className="w-8 h-px bg-[#222d34] my-1.5" />
            <RailButton section="manage" label="Manage Groups" icon={Folders} />
            <RailButton
              section="console"
              label="Admin Console"
              icon={ShieldCheck}
              badge={unreadQueryCount}
            />
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-2">
        {!hideMobileView && (
          <button
            type="button"
            onClick={onOpenMobileView}
            title="Mobile View"
            aria-label="Mobile View"
            className="h-10 w-10 rounded-full flex items-center justify-center text-[#8696a0] hover:bg-[#2a3942]/70 hover:text-[#e9edef] transition cursor-pointer"
          >
            <DeviceMobile size={21} />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenProfile}
          title={`${user.name} — Profile & Settings`}
          aria-label="Open profile menu"
          className="h-9 w-9 rounded-full bg-[#005c4b] border border-[#00a884]/40 text-sm font-bold text-[#e9edef] flex items-center justify-center hover:ring-2 hover:ring-[#00a884]/50 transition cursor-pointer"
        >
          {user.name.slice(0, 1).toUpperCase()}
        </button>
      </div>
    </aside>
  );
}
