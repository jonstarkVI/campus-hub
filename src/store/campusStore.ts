import type {
  CampusStoreState,
  Department,
  Gender,
  HostelBlock,
  HostelType,
  ResidenceType,
  User,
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
    auditLogs: [],
    pinsByUser: {},
    recentlyViewedByUser: {},
    visitCountsByUser: {},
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

export function addDepartmentToState(
  state: CampusStoreState,
  rawName: string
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
  };
  saveStoreState(next);
  return { state: next, department };
}

/**
 * Enforces uniqueness strictly on (hostelType, name.trim().toLowerCase())
 * so the exact same block name (e.g. "A" or "Block A") can exist in BOTH mens and womens.
 */
export function addHostelBlockToState(
  state: CampusStoreState,
  rawName: string,
  hostelType: HostelType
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
  const next: CampusStoreState = {
    ...state,
    hostelBlocks: [...state.hostelBlocks, block],
  };
  saveStoreState(next);
  return { state: next, block };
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
