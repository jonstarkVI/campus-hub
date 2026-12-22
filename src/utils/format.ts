import type { DeptSection, ScopeType } from '../types/campus';

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural ?? `${singular}s`}`;
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Just now';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function getScopeBadgeClasses(scope: ScopeType, deptSection?: DeptSection): string {
  if (scope === 'universal') {
    return 'bg-teal-500/15 border-teal-500/25 text-teal-400';
  }
  if (scope === 'hostel') {
    return 'bg-amber-500/15 border-amber-500/25 text-amber-400';
  }
  if (deptSection === 'core' || deptSection === 'elective') {
    return 'bg-violet-500/15 border-violet-500/25 text-violet-400';
  }
  return 'bg-blue-500/15 border-blue-500/25 text-blue-400';
}
