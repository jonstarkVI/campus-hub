export type Gender = 'male' | 'female';
export type HostelType = 'mens' | 'womens';
export type ResidenceType = 'hostel' | 'day_scholar';
export type HostelVisibilityType = 'mens' | 'womens' | 'day_scholar';
export type UserRole = 'admin' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  adminTitle?: string;
  gender?: Gender;
  departmentId: string | null;
  year?: 1 | 2 | 3 | 4;
  residence?: ResidenceType;
  hostelType?: HostelType | null;
  hostelBlockId?: string | null;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface HostelBlock {
  id: string;
  name: string;
  hostelType: HostelType;
}

export type VisibilityMode = 'universal' | 'restricted' | 'specific_members';

export interface VisibilityConfig {
  mode: VisibilityMode;
  departmentIds: string[];
  years: number[];
  hostelTypes: HostelVisibilityType[];
  hostelBlockIds: string[];
  allowedUserIds: string[];
  excludedUserIds: string[];
}

export type ScopeType = 'universal' | 'hostel' | 'department';
export type DeptSection = 'general' | 'core' | 'elective';

export interface Folder {
  id: string;
  name: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  createdAt: string;
  createdBy: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  createdAt: string;
  createdBy: string;
}

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
  editedAt?: string;
  replyToId?: string;
  pinned?: boolean;
}

export interface DirectMessageThread {
  id: string;
  participantIds: [string, string];
  updatedAt: string;
}

export interface AdminQuery {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  body: string;
  status: 'open' | 'resolved';
  unread: boolean;
  createdAt: string;
  reply?: string;
}

export interface ModerationItem {
  id: string;
  roomId: string;
  messageId: string;
  reason: string;
  reportedBy: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  before?: string;
  after?: string;
  createdAt: string;
}

export interface CampusStoreState {
  users: User[];
  currentUser: User | null;
  departments: Department[];
  hostelBlocks: HostelBlock[];
  folders: Folder[];
  groups: Group[];
  messagesByRoom: Record<string, Message[]>;
  dms: DirectMessageThread[];
  queries: AdminQuery[];
  moderationQueue: ModerationItem[];
  auditLogs: AuditLogEntry[];
  pinsByUser: Record<string, string[]>;
  recentlyViewedByUser: Record<string, string[]>;
  visitCountsByUser: Record<string, Record<string, number>>;
}
