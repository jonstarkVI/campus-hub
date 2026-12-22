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
export type GroupKind = 'chat' | 'broadcast' | 'forum' | 'files';

export interface GroupSettings {
  adminsOnly?: boolean;
  slowModeSeconds?: number;
  approveNewMembers?: boolean;
  archived?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  settings?: GroupSettings;
  createdAt: string;
  createdBy: string;
}

export interface Group {
  id: string;
  name: string;
  kind?: GroupKind;
  description?: string;
  scope: ScopeType;
  parentId: string | null;
  deptSection?: DeptSection;
  visibility: VisibilityConfig;
  settings?: GroupSettings;
  createdAt: string;
  createdBy: string;
}

export type AttachmentType =
  | 'image'
  | 'video'
  | 'document'
  | 'voice'
  | 'video_note'
  | 'poll'
  | 'event'
  | 'location'
  | 'contact'
  | 'gif'
  | 'sticker';

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface ChatAttachment {
  type: AttachmentType;
  url?: string;
  name?: string;
  sizeLabel?: string;
  hd?: boolean;
  durationSec?: number;
  // Poll
  question?: string;
  options?: PollOption[];
  multiChoice?: boolean;
  anonymous?: boolean;
  // Event
  title?: string;
  startsAt?: string;
  venue?: string;
  rsvps?: Record<string, 'going' | 'maybe' | 'cant_go'>;
  // Location
  lat?: number;
  lng?: number;
  label?: string;
  isLive?: boolean;
  // Contact
  contactName?: string;
  contactEmail?: string;
}

export interface QuotedRef {
  messageId: string;
  senderName: string;
  snippet: string;
  fromGroupId?: string;
  fromGroupName?: string;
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
  quoted?: QuotedRef;
  pinned?: boolean;
  pinExpiresAt?: string | null;
  attachment?: ChatAttachment;
  viewOnce?: boolean;
  viewedBy?: string[];
  reactions?: Record<string, string[]>;
  starredBy?: string[];
  deletedFor?: string[];
  deletedForEveryone?: boolean;
  forwarded?: boolean;
  readBy?: string[];
  deliveredTo?: string[];
}

export interface DirectMessageThread {
  id: string;
  participantIds: [string, string];
  updatedAt: string;
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  isFavourite?: boolean;
  unread?: boolean;
  lockPin?: string | null;
}

export type DisappearingTimer = 'off' | '24h' | '7d' | '90d';

export interface PrivacySettings {
  readReceipts: boolean;
  lastSeen: 'everyone' | 'campus' | 'nobody';
  defaultDisappearingTimer: DisappearingTimer;
  blockedUserIds: string[];
}

export interface RoomPreferences {
  wallpaper?: string;
  disappearingTimer?: DisappearingTimer;
  lockPin?: string | null;
  draft?: string;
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

export interface BannedUserEntry {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  reason: string;
  bannedBy: string;
  createdAt: string;
}

export interface JoinRequest {
  id: string;
  userId: string;
  userName: string;
  groupId: string;
  groupName: string;
  status: 'pending' | 'approved' | 'rejected';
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
  bannedUsers: BannedUserEntry[];
  joinRequests: JoinRequest[];
  auditLogs: AuditLogEntry[];
  pinsByUser: Record<string, string[]>;
  recentlyViewedByUser: Record<string, string[]>;
  visitCountsByUser: Record<string, Record<string, number>>;
  privacyByUser?: Record<string, PrivacySettings>;
  roomPrefsByUser?: Record<string, Record<string, RoomPreferences>>;
}
