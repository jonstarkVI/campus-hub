import { useState } from 'react';
import {
  ClockCounterClockwise,
  EnvelopeSimple,
  Flag,
  PaperPlaneRight,
  ShieldCheck,
  UserCircleMinus,
  Users,
} from '@phosphor-icons/react';
import type {
  AdminQuery,
  AuditLogEntry,
  BannedUserEntry,
  JoinRequest,
  ModerationItem,
  User,
} from '../types/campus';

type ConsoleTab = 'queries' | 'moderation' | 'banned' | 'team' | 'audit';

interface AdminConsoleViewProps {
  queries: AdminQuery[];
  moderationQueue: ModerationItem[];
  bannedUsers: BannedUserEntry[];
  joinRequests: JoinRequest[];
  admins: User[];
  auditLogs: AuditLogEntry[];
  onReplyQuery: (queryId: string, reply: string) => void;
  onMarkQueryRead: (queryId: string) => void;
  onUpdateModeration: (itemId: string, status: 'resolved' | 'dismissed') => void;
  onUnbanUser: (banId: string) => void;
  onUpdateJoinRequest: (reqId: string, status: 'approved' | 'rejected') => void;
}

export function AdminConsoleView({
  queries,
  moderationQueue,
  bannedUsers,
  joinRequests,
  admins,
  auditLogs,
  onReplyQuery,
  onMarkQueryRead,
  onUpdateModeration,
  onUnbanUser,
  onUpdateJoinRequest,
}: AdminConsoleViewProps) {
  const [tab, setTab] = useState<ConsoleTab>('queries');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const unreadCount = queries.filter((q) => q.unread).length;
  const pendingModCount = moderationQueue.filter((m) => m.status === 'pending').length;
  const pendingReqCount = joinRequests.filter((r) => r.status === 'pending').length;

  const tabs: { key: ConsoleTab; label: string; icon: typeof EnvelopeSimple; badge?: number }[] = [
    { key: 'queries', label: 'Queries / Mail', icon: EnvelopeSimple, badge: unreadCount },
    { key: 'moderation', label: 'Moderation Queue', icon: Flag, badge: pendingModCount },
    {
      key: 'banned',
      label: 'Banned / Requests',
      icon: UserCircleMinus,
      badge: bannedUsers.length + pendingReqCount,
    },
    { key: 'team', label: 'Team', icon: Users },
    { key: 'audit', label: 'Audit Log', icon: ClockCounterClockwise },
  ];

  return (
    <div className="space-y-5 pb-20">
      <div>
        <h1 className="text-lg font-bold text-white flex items-center gap-2">
          <ShieldCheck size={20} weight="fill" className="text-emerald-400" />
          Admin Console
        </h1>
        <p className="text-xs text-zinc-400">
          Moderation, student queries, access governance &amp; audit trail
        </p>
      </div>

      {/* Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map(({ key, label, icon: Icon, badge }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 shrink-0 border transition cursor-pointer ${
                active
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#12141B] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon size={15} weight={active ? 'fill' : 'regular'} />
              <span>{label}</span>
              {badge !== undefined && badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-zinc-950 text-[10px] font-bold tabular-nums">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bento-card rounded-2xl p-4 sm:p-5">
        {tab === 'queries' && (
          <div className="space-y-3">
            {queries.length === 0 ? (
              <p className="text-xs text-zinc-500 italic py-6 text-center">
                No student queries yet. Student &ldquo;Message Admin&rdquo; tickets will appear here.
              </p>
            ) : (
              queries.map((q) => (
                <div
                  key={q.id}
                  onClick={() => q.unread && onMarkQueryRead(q.id)}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    q.unread
                      ? 'bg-emerald-500/5 border-emerald-500/30'
                      : 'bg-white/[0.02] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">{q.subject}</div>
                      <div className="text-[11px] text-zinc-400">
                        {q.userName} ({q.userEmail})
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        q.status === 'resolved'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">{q.body}</p>
                  {q.reply ? (
                    <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2.5 text-xs text-emerald-200">
                      <span className="font-semibold text-emerald-400">Admin Reply:</span> {q.reply}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[q.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((p) => ({ ...p, [q.id]: e.target.value }))
                        }
                        placeholder="Write a reply..."
                        className="flex-1 min-h-[38px] rounded-lg bg-[#09090B] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const text = replyDrafts[q.id]?.trim();
                          if (!text) return;
                          onReplyQuery(q.id, text);
                          setReplyDrafts((p) => ({ ...p, [q.id]: '' }));
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <PaperPlaneRight size={13} weight="fill" />
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'moderation' && (
          <div className="space-y-3">
            {moderationQueue.length === 0 ? (
              <p className="text-xs text-zinc-500 italic py-6 text-center">
                Moderation queue is clear. Flagged messages will appear here.
              </p>
            ) : (
              moderationQueue.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">{item.reason}</div>
                    <div className="text-[11px] text-zinc-400">
                      Room: {item.roomId} · Reported by {item.reportedBy}
                    </div>
                  </div>
                  {item.status === 'pending' ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateModeration(item.id, 'resolved')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateModeration(item.id, 'dismissed')}
                        className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-zinc-300 text-[11px] font-semibold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] uppercase text-zinc-500">{item.status}</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'banned' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-300">Banned Users</div>
              {bannedUsers.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">No banned users.</p>
              ) : (
                bannedUsers.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl bg-white/[0.02] border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {b.userName} ({b.userEmail})
                      </div>
                      <div className="text-zinc-400">{b.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnbanUser(b.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold cursor-pointer"
                    >
                      Unban
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <div className="text-xs font-semibold text-zinc-300">Join Requests</div>
              {joinRequests.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">No pending join requests.</p>
              ) : (
                joinRequests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-white/[0.02] border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{r.userName}</span> requested to
                      join <span className="text-emerald-300">{r.groupName}</span>
                    </div>
                    {r.status === 'pending' ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateJoinRequest(r.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateJoinRequest(r.id, 'rejected')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] uppercase text-zinc-500">{r.status}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="space-y-2.5">
            {admins.map((admin) => (
              <div
                key={admin.id}
                className="rounded-xl bg-white/[0.02] border border-white/[0.08] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <ShieldCheck size={18} weight="fill" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{admin.name}</div>
                    <div className="text-[11px] text-zinc-400">{admin.email}</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[10px] font-semibold text-emerald-300">
                  {admin.adminTitle ?? 'Admin'}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-zinc-500 italic py-6 text-center">
                No audit entries yet. Every admin create, edit, and delete is recorded here.
              </p>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-white/[0.02] border border-white/[0.06] px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{log.action}</span>
                    <span className="text-[10px] text-zinc-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    By <span className="text-emerald-300 font-medium">{log.actorName}</span>
                  </div>
                  {(log.before || log.after) && (
                    <div className="text-[11px] font-mono text-zinc-300 bg-[#09090B] rounded-lg px-2.5 py-1.5 border border-white/[0.05]">
                      {log.before ?? '∅'} <span className="text-emerald-400">→</span>{' '}
                      {log.after ?? '∅'}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
