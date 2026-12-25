const AVATAR_PALETTES = [
  'bg-teal-600/25 text-teal-200 border-teal-500/20',
  'bg-indigo-600/25 text-indigo-200 border-indigo-500/20',
  'bg-emerald-600/25 text-emerald-200 border-emerald-500/20',
  'bg-amber-600/25 text-amber-200 border-amber-500/20',
  'bg-rose-600/25 text-rose-200 border-rose-500/20',
  'bg-cyan-600/25 text-cyan-200 border-cyan-500/20',
  'bg-violet-600/25 text-violet-200 border-violet-500/20',
  'bg-slate-600/30 text-slate-200 border-slate-500/20',
];

export function getDeterministicAvatarClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return '?';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}
