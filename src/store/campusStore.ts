import type {
  AdminQuery,
  AuditLogEntry,
  CampusStoreState,
  Department,
  DeptSection,
  DirectMessageThread,
  Folder,
  Gender,
  Group,
  GroupKind,
  GroupSettings,
  HostelBlock,
  HostelType,
  Message,
  ModerationItem,
  PrivacySettings,
  ResidenceType,
  RoomPreferences,
  ScopeType,
  User,
  VisibilityConfig,
} from '../types/campus';

const STORAGE_KEY = 'campus_hub_workspace_v1';
const CURRENT_USER_KEY = 'campus_hub_current_user_id_v1';

export const BUILT_IN_ADMINS: User[] = [
  {
    id: 'admin-community-lead',
    name: 'Community Lead',
    email: 'admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Community Lead',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'admin-academics',
    name: 'Academic Admin',
    email: 'academics.admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Academic Admin',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'admin-placements',
    name: 'Placements Admin',
    email: 'placements.admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Placements Admin',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export function createCleanSlateState(): CampusStoreState {
  return {
    users: [...BUILT_IN_ADMINS],
    currentUser: null,
    departments: [],
    hostelBlocks: [],
    folders: [],
    groups: [],
    messagesByRoom: {},
    dms: [],
    queries: [],
    moderationQueue: [],
    bannedUsers: [],
    joinRequests: [],
    auditLogs: [],
    pinsByUser: {},
    recentlyViewedByUser: {},
    visitCountsByUser: {},
    privacyByUser: {},
    roomPrefsByUser: {},
  };
}

function ensureBuiltInAdmins(users: User[]): User[] {
  const map = new Map<string, User>();
  for (const admin of BUILT_IN_ADMINS) {
    map.set(admin.email.toLowerCase(), admin);
  }
  for (const user of users) {
    const key = user.email.toLowerCase();
    if (!map.has(key)) {
      map.set(key, user);
    }
  }
  return Array.from(map.values());
}

export function loadStoreState(): CampusStoreState {
  const base = createCleanSlateState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const savedUserId = localStorage.getItem(CURRENT_USER_KEY);

    if (!raw) {
      saveStoreState(base);
      return base;
    }

    const parsed = JSON.parse(raw) as Partial<CampusStoreState>;
    const users = ensureBuiltInAdmins(Array.isArray(parsed.users) ? parsed.users : []);
    const currentUser = savedUserId
      ? users.find((u) => u.id === savedUserId) ?? null
      : null;

    return {
      users,
      currentUser,
      departments: Array.isArray(parsed.departments) ? parsed.departments : [],
      hostelBlocks: Array.isArray(parsed.hostelBlocks) ? parsed.hostelBlocks : [],
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      messagesByRoom:
        parsed.messagesByRoom && typeof parsed.messagesByRoom === 'object'
          ? parsed.messagesByRoom
          : {},
      dms: Array.isArray(parsed.dms) ? parsed.dms : [],
      queries: Array.isArray(parsed.queries) ? parsed.queries : [],
      moderationQueue: Array.isArray(parsed.moderationQueue) ? parsed.moderationQueue : [],
      bannedUsers: Array.isArray(parsed.bannedUsers) ? parsed.bannedUsers : [],
      joinRequests: Array.isArray(parsed.joinRequests) ? parsed.joinRequests : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      pinsByUser:
        parsed.pinsByUser && typeof parsed.pinsByUser === 'object' ? parsed.pinsByUser : {},
      recentlyViewedByUser:
        parsed.recentlyViewedByUser && typeof parsed.recentlyViewedByUser === 'object'
          ? parsed.recentlyViewedByUser
          : {},
      visitCountsByUser:
        parsed.visitCountsByUser && typeof parsed.visitCountsByUser === 'object'
          ? parsed.visitCountsByUser
          : {},
      privacyByUser:
        parsed.privacyByUser && typeof parsed.privacyByUser === 'object'
          ? parsed.privacyByUser
          : {},
      roomPrefsByUser:
        parsed.roomPrefsByUser && typeof parsed.roomPrefsByUser === 'object'
          ? parsed.roomPrefsByUser
          : {},
    };
  } catch {
    saveStoreState(base);
    return base;
  }
}

export function saveStoreState(state: CampusStoreState): void {
  const { currentUser, ...persisted } = state;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  if (currentUser) {
    localStorage.setItem(CURRENT_USER_KEY, currentUser.id);
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function clearCurrentUserOnly(state: CampusStoreState): CampusStoreState {
  localStorage.removeItem(CURRENT_USER_KEY);
  return {
    ...state,
    currentUser: null,
  };
}

export function resetWorkspaceKeepingAdmins(): CampusStoreState {
  const clean = createCleanSlateState();
  saveStoreState(clean);
  return clean;
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function appendAudit(
  state: CampusStoreState,
  actor: User | null | undefined,
  action: string,
  targetType: string,
  targetId: string,
  before?: string,
  after?: string
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: generateId('audit'),
    actorId: actor?.id ?? 'system',
    actorName: actor ? (actor.adminTitle ? `${actor.name} (${actor.adminTitle})` : actor.name) : 'System',
    action,
    targetType,
    targetId,
    before,
    after,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...state.auditLogs];
}

export function addDepartmentToState(
  state: CampusStoreState,
  rawName: string,
  actor?: User | null
): { state: CampusStoreState; error?: string; department?: Department } {
  const name = rawName.trim();
  if (!name) {
    return { state, error: 'Department name is required.' };
  }
  const exists = state.departments.some(
    (d) => d.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    return { state, error: 'A department with this name already exists.' };
  }
  const department: Department = { id: generateId('dept'), name };
  const next: CampusStoreState = {
    ...state,
    departments: [...state.departments, department],
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Created Department',
      'department',
      department.id,
      undefined,
      department.name
    ),
  };
  saveStoreState(next);
  return { state: next, department };
}

export function renameDepartmentInState(
  state: CampusStoreState,
  deptId: string,
  rawName: string,
  actor?: User | null
): { state: CampusStoreState; error?: string } {
  const name = rawName.trim();
  if (!name) return { state, error: 'Department name cannot be empty.' };
  const existing = state.departments.find((d) => d.id === deptId);
  if (!existing) return { state, error: 'Department not found.' };
  const duplicate = state.departments.some(
    (d) => d.id !== deptId && d.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) return { state, error: 'A department with this name already exists.' };

  const next: CampusStoreState = {
    ...state,
    departments: state.departments.map((d) => (d.id === deptId ? { ...d, name } : d)),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Renamed Department',
      'department',
      deptId,
      existing.name,
      name
    ),
  };
  saveStoreState(next);
  return { state: next };
}

export function deleteDepartmentFromState(
  state: CampusStoreState,
  deptId: string,
  actor?: User | null
): CampusStoreState {
  const existing = state.departments.find((d) => d.id === deptId);
  if (!existing) return state;

  const nextUsers = state.users.map((u) =>
    u.departmentId === deptId ? { ...u, departmentId: null } : u
  );
  const nextCurrentUser =
    state.currentUser?.departmentId === deptId
      ? { ...state.currentUser, departmentId: null }
      : state.currentUser;

  const next: CampusStoreState = {
    ...state,
    departments: state.departments.filter((d) => d.id !== deptId),
    users: nextUsers,
    currentUser: nextCurrentUser,
    folders: state.folders.map((f) => ({
      ...f,
      visibility: {
        ...f.visibility,
        departmentIds: f.visibility.departmentIds.filter((id) => id !== deptId),
      },
    })),
    groups: state.groups.map((g) => ({
      ...g,
      visibility: {
        ...g.visibility,
        departmentIds: g.visibility.departmentIds.filter((id) => id !== deptId),
      },
    })),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Deleted Department',
      'department',
      deptId,
      existing.name,
      undefined
    ),
  };
  saveStoreState(next);
  return next;
}

/**
 * Enforces uniqueness strictly on (hostelType, name.trim().toLowerCase())
 * so the exact same block name (e.g. "A" or "Block A") can exist in BOTH mens and womens.
 */
export function addHostelBlockToState(
  state: CampusStoreState,
  rawName: string,
  hostelType: HostelType,
  actor?: User | null
): { state: CampusStoreState; error?: string; block?: HostelBlock } {
  const name = rawName.trim();
  if (!name) {
    return { state, error: 'Hostel block name is required.' };
  }
  const duplicate = state.hostelBlocks.some(
    (b) =>
      b.hostelType === hostelType &&
      b.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    const label = hostelType === 'mens' ? "Men's Hostel" : "Women's Hostel";
    return { state, error: `Block "${name}" already exists in ${label}.` };
  }
  const block: HostelBlock = {
    id: generateId(`hb_${hostelType}`),
    name,
    hostelType,
  };
  const label = hostelType === 'mens' ? "Men's" : "Women's";
  const next: CampusStoreState = {
    ...state,
    hostelBlocks: [...state.hostelBlocks, block],
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Created Hostel Block',
      'hostel_block',
      block.id,
      undefined,
      `${label} · ${block.name}`
    ),
  };
  saveStoreState(next);
  return { state: next, block };
}

export function renameHostelBlockInState(
  state: CampusStoreState,
  blockId: string,
  rawName: string,
  actor?: User | null
): { state: CampusStoreState; error?: string } {
  const name = rawName.trim();
  if (!name) return { state, error: 'Block name cannot be empty.' };
  const existing = state.hostelBlocks.find((b) => b.id === blockId);
  if (!existing) return { state, error: 'Hostel block not found.' };
  const duplicate = state.hostelBlocks.some(
    (b) =>
      b.id !== blockId &&
      b.hostelType === existing.hostelType &&
      b.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    const label = existing.hostelType === 'mens' ? "Men's Hostel" : "Women's Hostel";
    return { state, error: `Block "${name}" already exists in ${label}.` };
  }
  const label = existing.hostelType === 'mens' ? "Men's" : "Women's";
  const next: CampusStoreState = {
    ...state,
    hostelBlocks: state.hostelBlocks.map((b) => (b.id === blockId ? { ...b, name } : b)),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Renamed Hostel Block',
      'hostel_block',
      blockId,
      `${label} · ${existing.name}`,
      `${label} · ${name}`
    ),
  };
  saveStoreState(next);
  return { state: next };
}

export function deleteHostelBlockFromState(
  state: CampusStoreState,
  blockId: string,
  actor?: User | null
): CampusStoreState {
  const existing = state.hostelBlocks.find((b) => b.id === blockId);
  if (!existing) return state;
  const label = existing.hostelType === 'mens' ? "Men's" : "Women's";

  const next: CampusStoreState = {
    ...state,
    hostelBlocks: state.hostelBlocks.filter((b) => b.id !== blockId),
    users: state.users.map((u) =>
      u.hostelBlockId === blockId ? { ...u, hostelBlockId: null } : u
    ),
    currentUser:
      state.currentUser?.hostelBlockId === blockId
        ? { ...state.currentUser, hostelBlockId: null }
        : state.currentUser,
    folders: state.folders.map((f) => ({
      ...f,
      visibility: {
        ...f.visibility,
        hostelBlockIds: f.visibility.hostelBlockIds.filter((id) => id !== blockId),
      },
    })),
    groups: state.groups.map((g) => ({
      ...g,
      visibility: {
        ...g.visibility,
        hostelBlockIds: g.visibility.hostelBlockIds.filter((id) => id !== blockId),
      },
    })),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Deleted Hostel Block',
      'hostel_block',
      blockId,
      `${label} · ${existing.name}`,
      undefined
    ),
  };
  saveStoreState(next);
  return next;
}

export interface StudentSignupPayload {
  name: string;
  email: string;
  password: string;
  gender: Gender;
  departmentId: string | null;
  year: 1 | 2 | 3 | 4;
  residence: ResidenceType;
  hostelBlockId: string | null;
}

export function registerStudentInState(
  state: CampusStoreState,
  payload: StudentSignupPayload
): { state: CampusStoreState; error?: string; user?: User } {
  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();

  if (!name) return { state, error: 'Full name is required.' };
  if (!email.endsWith('@university.edu')) {
    return { state, error: 'Please use a valid @university.edu email address.' };
  }
  if (payload.password.length < 6) {
    return { state, error: 'Password must be at least 6 characters.' };
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    return { state, error: 'An account with this email already exists.' };
  }

  const expectedHostelType: HostelType | null =
    payload.residence === 'hostel'
      ? payload.gender === 'male'
        ? 'mens'
        : 'womens'
      : null;

  let resolvedBlockId: string | null = null;
  if (payload.residence === 'hostel' && payload.hostelBlockId) {
    const matchingBlock = state.hostelBlocks.find(
      (b) => b.id === payload.hostelBlockId && b.hostelType === expectedHostelType
    );
    resolvedBlockId = matchingBlock ? matchingBlock.id : null;
  }

  const user: User = {
    id: generateId('stu'),
    name,
    email,
    password: payload.password,
    role: 'student',
    gender: payload.gender,
    departmentId: payload.departmentId || null,
    year: payload.year,
    residence: payload.residence,
    hostelType: expectedHostelType,
    hostelBlockId: resolvedBlockId,
    createdAt: new Date().toISOString(),
  };

  const next: CampusStoreState = {
    ...state,
    users: [...state.users, user],
    currentUser: user,
  };
  saveStoreState(next);
  return { state: next, user };
}

export function loginInState(
  state: CampusStoreState,
  rawEmail: string,
  password: string
): { state: CampusStoreState; error?: string; user?: User } {
  const email = rawEmail.trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === email);
  if (!user || user.password !== password) {
    return { state, error: 'Invalid @university.edu email or password.' };
  }
  const next: CampusStoreState = {
    ...state,
    currentUser: user,
  };
  saveStoreState(next);
  return { state: next, user };
}

export interface FolderUpsertPayload {
  name: string;
  description?: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  settings?: GroupSettings;
}

export interface GroupUpsertPayload {
  name: string;
  kind: GroupKind;
  description?: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  settings?: GroupSettings;
}

function summarizeSpace(
  name: string,
  scope: ScopeType,
  vis: VisibilityConfig,
  departments: Department[],
  hostelBlocks: HostelBlock[],
  deptSection?: DeptSection
): string {
  if (scope === 'universal') return `${name} [Universal]`;
  if (scope === 'hostel') {
    const types = vis.hostelTypes.join(', ') || 'any';
    const blocks = vis.hostelBlockIds
      .map((id) => hostelBlocks.find((b) => b.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    return `${name} [Hostel: ${types}${blocks ? ` · ${blocks}` : ''}]`;
  }
  const depts = vis.departmentIds
    .map((id) => departments.find((d) => d.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const yrs = vis.years.length > 0 ? `Yr ${vis.years.join(',')}` : 'All Yrs';
  return `${name} [Dept: ${depts || 'All'} · ${yrs} · ${deptSection ?? 'general'}]`;
}

export function createFolderInState(
  state: CampusStoreState,
  payload: FolderUpsertPayload,
  actor?: User | null
): { state: CampusStoreState; error?: string; folder?: Folder } {
  const name = payload.name.trim();
  if (!name) return { state, error: 'Folder name is required.' };
  const activeActor = actor ?? state.currentUser;
  const folder: Folder = {
    id: generateId('fld'),
    name,
    description: payload.description?.trim() || undefined,
    scope: payload.scope,
    parentId: payload.parentId,
    deptSection: payload.scope === 'department' ? payload.deptSection ?? 'general' : undefined,
    visibility:
      payload.scope === 'hostel'
        ? { ...payload.visibility, departmentIds: [], years: [] }
        : payload.visibility,
    settings: payload.settings,
    createdAt: new Date().toISOString(),
    createdBy: activeActor?.id ?? 'system',
  };
  const next: CampusStoreState = {
    ...state,
    folders: [...state.folders, folder],
    auditLogs: appendAudit(
      state,
      activeActor,
      'Created Folder',
      'folder',
      folder.id,
      undefined,
      summarizeSpace(
        folder.name,
        folder.scope,
        folder.visibility,
        state.departments,
        state.hostelBlocks,
        folder.deptSection
      )
    ),
  };
  saveStoreState(next);
  return { state: next, folder };
}

export function updateFolderInState(
  state: CampusStoreState,
  folderId: string,
  payload: FolderUpsertPayload,
  actor?: User | null
): { state: CampusStoreState; error?: string } {
  const existing = state.folders.find((f) => f.id === folderId);
  if (!existing) return { state, error: 'Folder not found.' };
  const name = payload.name.trim();
  if (!name) return { state, error: 'Folder name is required.' };

  const updated: Folder = {
    ...existing,
    name,
    description: payload.description?.trim() || undefined,
    scope: payload.scope,
    parentId: payload.parentId === folderId ? existing.parentId : payload.parentId,
    deptSection: payload.scope === 'department' ? payload.deptSection ?? 'general' : undefined,
    visibility:
      payload.scope === 'hostel'
        ? { ...payload.visibility, departmentIds: [], years: [] }
        : payload.visibility,
    settings: payload.settings,
  };

  const next: CampusStoreState = {
    ...state,
    folders: state.folders.map((f) => (f.id === folderId ? updated : f)),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Updated Folder',
      'folder',
      folderId,
      summarizeSpace(
        existing.name,
        existing.scope,
        existing.visibility,
        state.departments,
        state.hostelBlocks,
        existing.deptSection
      ),
      summarizeSpace(
        updated.name,
        updated.scope,
        updated.visibility,
        state.departments,
        state.hostelBlocks,
        updated.deptSection
      )
    ),
  };
  saveStoreState(next);
  return { state: next };
}

export function deleteFolderFromState(
  state: CampusStoreState,
  folderId: string,
  mode: 'move_out' | 'delete_children',
  actor?: User | null
): CampusStoreState {
  const existing = state.folders.find((f) => f.id === folderId);
  if (!existing) return state;

  let nextFolders = state.folders.filter((f) => f.id !== folderId);
  let nextGroups = state.groups;

  if (mode === 'move_out') {
    nextFolders = nextFolders.map((f) =>
      f.parentId === folderId ? { ...f, parentId: existing.parentId } : f
    );
    nextGroups = nextGroups.map((g) =>
      g.parentId === folderId ? { ...g, parentId: existing.parentId } : g
    );
  } else {
    const toRemoveFolderIds = new Set<string>([folderId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const f of state.folders) {
        if (f.parentId && toRemoveFolderIds.has(f.parentId) && !toRemoveFolderIds.has(f.id)) {
          toRemoveFolderIds.add(f.id);
          changed = true;
        }
      }
    }
    nextFolders = state.folders.filter((f) => !toRemoveFolderIds.has(f.id));
    nextGroups = state.groups.filter((g) => !g.parentId || !toRemoveFolderIds.has(g.parentId));
  }

  const next: CampusStoreState = {
    ...state,
    folders: nextFolders,
    groups: nextGroups,
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      mode === 'move_out' ? 'Deleted Folder (Kept Children)' : 'Deleted Folder & Children',
      'folder',
      folderId,
      existing.name,
      undefined
    ),
  };
  saveStoreState(next);
  return next;
}

export function createGroupInState(
  state: CampusStoreState,
  payload: GroupUpsertPayload,
  actor?: User | null
): { state: CampusStoreState; error?: string; group?: Group } {
  const name = payload.name.trim();
  if (!name) return { state, error: 'Group name is required.' };
  const activeActor = actor ?? state.currentUser;
  const group: Group = {
    id: generateId('grp'),
    name,
    kind: payload.kind,
    description: payload.description?.trim() || undefined,
    scope: payload.scope,
    parentId: payload.parentId,
    deptSection: payload.scope === 'department' ? payload.deptSection ?? 'general' : undefined,
    visibility:
      payload.scope === 'hostel'
        ? { ...payload.visibility, departmentIds: [], years: [] }
        : payload.visibility,
    settings: payload.settings,
    createdAt: new Date().toISOString(),
    createdBy: activeActor?.id ?? 'system',
  };
  const next: CampusStoreState = {
    ...state,
    groups: [...state.groups, group],
    auditLogs: appendAudit(
      state,
      activeActor,
      'Created Group',
      'group',
      group.id,
      undefined,
      summarizeSpace(
        group.name,
        group.scope,
        group.visibility,
        state.departments,
        state.hostelBlocks,
        group.deptSection
      )
    ),
  };
  saveStoreState(next);
  return { state: next, group };
}

export function updateGroupInState(
  state: CampusStoreState,
  groupId: string,
  payload: GroupUpsertPayload,
  actor?: User | null
): { state: CampusStoreState; error?: string } {
  const existing = state.groups.find((g) => g.id === groupId);
  if (!existing) return { state, error: 'Group not found.' };
  const name = payload.name.trim();
  if (!name) return { state, error: 'Group name is required.' };

  const updated: Group = {
    ...existing,
    name,
    kind: payload.kind,
    description: payload.description?.trim() || undefined,
    scope: payload.scope,
    parentId: payload.parentId,
    deptSection: payload.scope === 'department' ? payload.deptSection ?? 'general' : undefined,
    visibility:
      payload.scope === 'hostel'
        ? { ...payload.visibility, departmentIds: [], years: [] }
        : payload.visibility,
    settings: payload.settings,
  };

  const next: CampusStoreState = {
    ...state,
    groups: state.groups.map((g) => (g.id === groupId ? updated : g)),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Updated Group',
      'group',
      groupId,
      summarizeSpace(
        existing.name,
        existing.scope,
        existing.visibility,
        state.departments,
        state.hostelBlocks,
        existing.deptSection
      ),
      summarizeSpace(
        updated.name,
        updated.scope,
        updated.visibility,
        state.departments,
        state.hostelBlocks,
        updated.deptSection
      )
    ),
  };
  saveStoreState(next);
  return { state: next };
}

export function deleteGroupFromState(
  state: CampusStoreState,
  groupId: string,
  actor?: User | null
): CampusStoreState {
  const existing = state.groups.find((g) => g.id === groupId);
  if (!existing) return state;

  const next: CampusStoreState = {
    ...state,
    groups: state.groups.filter((g) => g.id !== groupId),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Deleted Group',
      'group',
      groupId,
      existing.name,
      undefined
    ),
  };
  saveStoreState(next);
  return next;
}

export function sendRoomMessageInState(
  state: CampusStoreState,
  roomId: string,
  text: string,
  sender: User
): CampusStoreState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const msg: Message = {
    id: generateId('msg'),
    roomId,
    senderId: sender.id,
    senderName: sender.name,
    text: trimmed,
    createdAt: new Date().toISOString(),
  };
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: {
      ...state.messagesByRoom,
      [roomId]: [...(state.messagesByRoom[roomId] ?? []), msg],
    },
  };
  saveStoreState(next);
  return next;
}

export function replyToQueryInState(
  state: CampusStoreState,
  queryId: string,
  replyText: string,
  actor?: User | null
): CampusStoreState {
  const existing = state.queries.find((q) => q.id === queryId);
  if (!existing) return state;
  const nextQueries: AdminQuery[] = state.queries.map((q) =>
    q.id === queryId
      ? { ...q, reply: replyText.trim(), status: 'resolved', unread: false }
      : q
  );
  const next: CampusStoreState = {
    ...state,
    queries: nextQueries,
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Replied to Query',
      'query',
      queryId,
      `open (${existing.subject})`,
      `resolved`
    ),
  };
  saveStoreState(next);
  return next;
}

export function markQueryReadInState(
  state: CampusStoreState,
  queryId: string
): CampusStoreState {
  const next: CampusStoreState = {
    ...state,
    queries: state.queries.map((q) => (q.id === queryId ? { ...q, unread: false } : q)),
  };
  saveStoreState(next);
  return next;
}

export function updateModerationItemInState(
  state: CampusStoreState,
  itemId: string,
  status: 'resolved' | 'dismissed',
  actor?: User | null
): CampusStoreState {
  const existing = state.moderationQueue.find((m) => m.id === itemId);
  if (!existing) return state;
  const next: CampusStoreState = {
    ...state,
    moderationQueue: state.moderationQueue.map((m) =>
      m.id === itemId ? { ...m, status } : m
    ),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      `Moderation ${status === 'resolved' ? 'Resolved' : 'Dismissed'}`,
      'moderation',
      itemId,
      existing.status,
      status
    ),
  };
  saveStoreState(next);
  return next;
}

export function unbanUserInState(
  state: CampusStoreState,
  banId: string,
  actor?: User | null
): CampusStoreState {
  const existing = state.bannedUsers.find((b) => b.id === banId);
  if (!existing) return state;
  const next: CampusStoreState = {
    ...state,
    bannedUsers: state.bannedUsers.filter((b) => b.id !== banId),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      'Unbanned User',
      'ban',
      banId,
      existing.userEmail,
      'active'
    ),
  };
  saveStoreState(next);
  return next;
}

export function updateJoinRequestInState(
  state: CampusStoreState,
  reqId: string,
  status: 'approved' | 'rejected',
  actor?: User | null
): CampusStoreState {
  const existing = state.joinRequests.find((r) => r.id === reqId);
  if (!existing) return state;
  const next: CampusStoreState = {
    ...state,
    joinRequests: state.joinRequests.map((r) => (r.id === reqId ? { ...r, status } : r)),
    auditLogs: appendAudit(
      state,
      actor ?? state.currentUser,
      `Join Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      'join_request',
      reqId,
      `${existing.userName} -> ${existing.groupName}`,
      status
    ),
  };
  saveStoreState(next);
  return next;
}

export function togglePinInState(
  state: CampusStoreState,
  userId: string,
  targetKey: string
): { state: CampusStoreState; pinned: boolean } {
  const current = state.pinsByUser[userId] ?? [];
  const exists = current.includes(targetKey);
  const nextList = exists
    ? current.filter((k) => k !== targetKey)
    : [targetKey, ...current];
  const next: CampusStoreState = {
    ...state,
    pinsByUser: {
      ...state.pinsByUser,
      [userId]: nextList,
    },
  };
  saveStoreState(next);
  return { state: next, pinned: !exists };
}

export function recordVisitInState(
  state: CampusStoreState,
  userId: string,
  targetKey: string
): CampusStoreState {
  const recent = state.recentlyViewedByUser[userId] ?? [];
  const nextRecent = [targetKey, ...recent.filter((k) => k !== targetKey)].slice(0, 12);
  const userCounts = state.visitCountsByUser[userId] ?? {};
  const next: CampusStoreState = {
    ...state,
    recentlyViewedByUser: {
      ...state.recentlyViewedByUser,
      [userId]: nextRecent,
    },
    visitCountsByUser: {
      ...state.visitCountsByUser,
      [userId]: {
        ...userCounts,
        [targetKey]: (userCounts[targetKey] ?? 0) + 1,
      },
    },
  };
  saveStoreState(next);
  return next;
}

export function submitAdminQueryInState(
  state: CampusStoreState,
  user: User,
  subject: string,
  body: string
): { state: CampusStoreState; error?: string } {
  const s = subject.trim();
  const b = body.trim();
  if (!s) return { state, error: 'Please enter a subject.' };
  if (!b) return { state, error: 'Please enter your message.' };

  const query: AdminQuery = {
    id: generateId('qry'),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    subject: s,
    body: b,
    status: 'open',
    unread: true,
    createdAt: new Date().toISOString(),
  };

  const next: CampusStoreState = {
    ...state,
    queries: [query, ...state.queries],
  };
  saveStoreState(next);
  return { state: next };
}

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  readReceipts: true,
  lastSeen: 'campus',
  defaultDisappearingTimer: 'off',
  blockedUserIds: [],
};

export function getPrivacyForUser(state: CampusStoreState, userId: string): PrivacySettings {
  return state.privacyByUser?.[userId] ?? DEFAULT_PRIVACY_SETTINGS;
}

export function updatePrivacySettingsInState(
  state: CampusStoreState,
  userId: string,
  patch: Partial<PrivacySettings>
): CampusStoreState {
  const current = getPrivacyForUser(state, userId);
  const next: CampusStoreState = {
    ...state,
    privacyByUser: {
      ...(state.privacyByUser ?? {}),
      [userId]: { ...current, ...patch },
    },
  };
  saveStoreState(next);
  return next;
}

export function toggleBlockUserInState(
  state: CampusStoreState,
  userId: string,
  targetUserId: string
): { state: CampusStoreState; blocked: boolean } {
  const current = getPrivacyForUser(state, userId);
  const exists = current.blockedUserIds.includes(targetUserId);
  const blockedUserIds = exists
    ? current.blockedUserIds.filter((id) => id !== targetUserId)
    : [...current.blockedUserIds, targetUserId];
  return {
    state: updatePrivacySettingsInState(state, userId, { blockedUserIds }),
    blocked: !exists,
  };
}

export function getRoomPrefs(
  state: CampusStoreState,
  userId: string,
  roomId: string
): RoomPreferences {
  return state.roomPrefsByUser?.[userId]?.[roomId] ?? {};
}

export function updateRoomPrefsInState(
  state: CampusStoreState,
  userId: string,
  roomId: string,
  patch: Partial<RoomPreferences>
): CampusStoreState {
  const userPrefs = state.roomPrefsByUser?.[userId] ?? {};
  const next: CampusStoreState = {
    ...state,
    roomPrefsByUser: {
      ...(state.roomPrefsByUser ?? {}),
      [userId]: {
        ...userPrefs,
        [roomId]: { ...(userPrefs[roomId] ?? {}), ...patch },
      },
    },
  };
  saveStoreState(next);
  return next;
}

export function getOrCreateDmThread(
  state: CampusStoreState,
  userId: string,
  otherUserId: string
): { state: CampusStoreState; thread: DirectMessageThread } {
  const existing = state.dms.find(
    (d) =>
      (d.participantIds[0] === userId && d.participantIds[1] === otherUserId) ||
      (d.participantIds[0] === otherUserId && d.participantIds[1] === userId)
  );
  if (existing) {
    return { state, thread: existing };
  }
  const thread: DirectMessageThread = {
    id: generateId('dm'),
    participantIds: [userId, otherUserId],
    updatedAt: new Date().toISOString(),
  };
  const next: CampusStoreState = {
    ...state,
    dms: [thread, ...state.dms],
  };
  saveStoreState(next);
  return { state: next, thread };
}

export function updateDmThreadMetaInState(
  state: CampusStoreState,
  dmId: string,
  patch: Partial<DirectMessageThread>
): CampusStoreState {
  const next: CampusStoreState = {
    ...state,
    dms: state.dms.map((d) => (d.id === dmId ? { ...d, ...patch } : d)),
  };
  saveStoreState(next);
  return next;
}

export function deleteDmThreadInState(state: CampusStoreState, dmId: string): CampusStoreState {
  const nextMessages = { ...state.messagesByRoom };
  delete nextMessages[dmId];
  const next: CampusStoreState = {
    ...state,
    dms: state.dms.filter((d) => d.id !== dmId),
    messagesByRoom: nextMessages,
  };
  saveStoreState(next);
  return next;
}

export function clearRoomMessagesInState(
  state: CampusStoreState,
  roomId: string
): CampusStoreState {
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: {
      ...state.messagesByRoom,
      [roomId]: [],
    },
  };
  saveStoreState(next);
  return next;
}

export function sendRichMessageInState(
  state: CampusStoreState,
  roomId: string,
  sender: User,
  payload: Omit<Message, 'id' | 'roomId' | 'senderId' | 'senderName' | 'createdAt'>
): CampusStoreState {
  const msg: Message = {
    ...payload,
    id: generateId('msg'),
    roomId,
    senderId: sender.id,
    senderName: sender.name,
    createdAt: new Date().toISOString(),
    deliveredTo: [sender.id],
    readBy: [sender.id],
  };
  const now = msg.createdAt;
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: {
      ...state.messagesByRoom,
      [roomId]: [...(state.messagesByRoom[roomId] ?? []), msg],
    },
    dms: state.dms.map((d) => (d.id === roomId ? { ...d, updatedAt: now, unread: false } : d)),
  };
  saveStoreState(next);
  return next;
}

export function toggleReactionInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  emoji: string,
  userId: string
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) => {
    if (m.id !== messageId) return m;
    const reactions = { ...(m.reactions ?? {}) };
    const users = reactions[emoji] ?? [];
    reactions[emoji] = users.includes(userId)
      ? users.filter((u) => u !== userId)
      : [...users, userId];
    if (reactions[emoji].length === 0) delete reactions[emoji];
    return { ...m, reactions };
  });
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function toggleStarInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  userId: string
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) => {
    if (m.id !== messageId) return m;
    const starred = m.starredBy ?? [];
    return {
      ...m,
      starredBy: starred.includes(userId)
        ? starred.filter((id) => id !== userId)
        : [...starred, userId],
    };
  });
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function pinMessageInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  durationHours: 24 | 168 | 720 | null
): CampusStoreState {
  const pinExpiresAt =
    durationHours === null
      ? null
      : new Date(Date.now() + durationHours * 3600 * 1000).toISOString();
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) =>
    m.id === messageId ? { ...m, pinned: durationHours !== null, pinExpiresAt } : m
  );
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function editMessageInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  newText: string
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) =>
    m.id === messageId
      ? { ...m, text: newText.trim(), editedAt: new Date().toISOString() }
      : m
  );
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function deleteMessageInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  mode: 'for_me' | 'for_everyone',
  actor: User
): CampusStoreState {
  const target = (state.messagesByRoom[roomId] ?? []).find((m) => m.id === messageId);
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) => {
    if (m.id !== messageId) return m;
    if (mode === 'for_me') {
      return { ...m, deletedFor: Array.from(new Set([...(m.deletedFor ?? []), actor.id])) };
    }
    return { ...m, deletedForEveryone: true, text: '', attachment: undefined };
  });

  const auditLogs =
    actor.role === 'admin' && mode === 'for_everyone' && target
      ? appendAudit(
          state,
          actor,
          'Deleted Message',
          'message',
          messageId,
          `${target.senderName}: "${target.text.slice(0, 40)}"`,
          '[deleted for everyone]'
        )
      : state.auditLogs;

  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
    auditLogs,
  };
  saveStoreState(next);
  return next;
}

export function markViewOnceViewedInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  userId: string
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) =>
    m.id === messageId
      ? { ...m, viewedBy: Array.from(new Set([...(m.viewedBy ?? []), userId])) }
      : m
  );
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function votePollInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  optionId: string,
  userId: string
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) => {
    if (m.id !== messageId || m.attachment?.type !== 'poll' || !m.attachment.options) return m;
    const multi = Boolean(m.attachment.multiChoice);
    const options = m.attachment.options.map((opt) => {
      if (opt.id === optionId) {
        const has = opt.voterIds.includes(userId);
        return {
          ...opt,
          voterIds: has ? opt.voterIds.filter((id) => id !== userId) : [...opt.voterIds, userId],
        };
      }
      if (!multi) {
        return { ...opt, voterIds: opt.voterIds.filter((id) => id !== userId) };
      }
      return opt;
    });
    return { ...m, attachment: { ...m.attachment, options } };
  });
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function rsvpEventInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  userId: string,
  choice: 'going' | 'maybe' | 'cant_go'
): CampusStoreState {
  const nextMsgs = (state.messagesByRoom[roomId] ?? []).map((m) => {
    if (m.id !== messageId || m.attachment?.type !== 'event') return m;
    return {
      ...m,
      attachment: {
        ...m.attachment,
        rsvps: { ...(m.attachment.rsvps ?? {}), [userId]: choice },
      },
    };
  });
  const next: CampusStoreState = {
    ...state,
    messagesByRoom: { ...state.messagesByRoom, [roomId]: nextMsgs },
  };
  saveStoreState(next);
  return next;
}

export function flagMessageToModerationInState(
  state: CampusStoreState,
  roomId: string,
  messageId: string,
  reason: string,
  reporter: User
): CampusStoreState {
  const item: ModerationItem = {
    id: generateId('mod'),
    roomId,
    messageId,
    reason: reason.trim() || 'Flagged by user',
    reportedBy: `${reporter.name} (${reporter.email})`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  const next: CampusStoreState = {
    ...state,
    moderationQueue: [item, ...state.moderationQueue],
  };
  saveStoreState(next);
  return next;
}
