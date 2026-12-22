import type {
  Folder,
  Group,
  HostelVisibilityType,
  ScopeType,
  User,
  VisibilityConfig,
} from '../types/campus';

/**
 * Resolves a student's effective hostel visibility token.
 */
function getUserHostelVisibilityType(user: User): HostelVisibilityType | null {
  if (user.residence === 'day_scholar') return 'day_scholar';
  if (user.residence === 'hostel' && (user.hostelType === 'mens' || user.hostelType === 'womens')) {
    return user.hostelType;
  }
  return null;
}

/**
 * Core visibility evaluator for any folder or group.
 * - Admins always bypass hiding.
 * - Hostel scope is strictly decoupled from department & year.
 * - Hostel block matching uses unique `hostelBlockId` + `hostelType`, never block name.
 */
export function isVisibleToUser(
  user: User | null,
  visibility: VisibilityConfig,
  scope: ScopeType
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;

  if (visibility.excludedUserIds.includes(user.id)) {
    return false;
  }

  if (visibility.mode === 'universal') {
    return true;
  }

  if (visibility.mode === 'specific_members') {
    return visibility.allowedUserIds.includes(user.id);
  }

  // mode === 'restricted'
  if (visibility.allowedUserIds.includes(user.id)) {
    return true;
  }

  // Hostels are decoupled from Department & Year
  if (scope !== 'hostel') {
    if (visibility.departmentIds.length > 0) {
      if (!user.departmentId || !visibility.departmentIds.includes(user.departmentId)) {
        return false;
      }
    }

    if (visibility.years.length > 0) {
      if (!user.year || !visibility.years.includes(user.year)) {
        return false;
      }
    }
  }

  if (visibility.hostelTypes.length > 0) {
    const userHostelVis = getUserHostelVisibilityType(user);
    if (!userHostelVis || !visibility.hostelTypes.includes(userHostelVis)) {
      return false;
    }
  }

  if (visibility.hostelBlockIds.length > 0) {
    if (user.residence !== 'hostel' || !user.hostelBlockId) {
      return false;
    }
    if (!visibility.hostelBlockIds.includes(user.hostelBlockId)) {
      return false;
    }
  }

  return true;
}

/**
 * Checks whether a user can access a folder, including all of its ancestor folders.
 */
export function canAccessFolder(
  user: User | null,
  folder: Folder,
  allFolders: Folder[]
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;

  const visited = new Set<string>();
  let current: Folder | undefined = folder;

  while (current) {
    if (visited.has(current.id)) return false;
    visited.add(current.id);

    if (!isVisibleToUser(user, current.visibility, current.scope)) {
      return false;
    }

    current = current.parentId
      ? allFolders.find((f) => f.id === current!.parentId)
      : undefined;
  }

  return true;
}

/**
 * Checks whether a user can access a group, including its parent folder chain if nested.
 */
export function canAccessGroup(
  user: User | null,
  group: Group,
  allFolders: Folder[]
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;

  if (!isVisibleToUser(user, group.visibility, group.scope)) {
    return false;
  }

  if (group.parentId) {
    const parent = allFolders.find((f) => f.id === group.parentId);
    if (parent && !canAccessFolder(user, parent, allFolders)) {
      return false;
    }
  }

  return true;
}
