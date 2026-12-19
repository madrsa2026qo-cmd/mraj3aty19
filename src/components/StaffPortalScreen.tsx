import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Database,
  Lightbulb,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  UserCog,
} from 'lucide-react';
import {
  AnnouncementDoc,
  AnnouncementType,
  AuditLogDoc,
  FeedbackItemDoc,
  FeedbackStatus,
  PublicUserProfile,
  SchemaMetaDoc,
  StaffRoleDoc,
  SupportTicketDoc,
  TicketInternalNoteDoc,
  TicketMessageDoc,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types';
import {
  addTicketInternalNote,
  assignStaffRole,
  createAnnouncement,
  deleteAnnouncement,
  deleteFeedbackItem,
  DeveloperUserDirectoryEntry,
  fetchAllAnnouncementsForAdmin,
  fetchAllFeedbackItemsForAdmin,
  fetchAllTicketsForStaff,
  fetchAllUsersForDeveloper,
  fetchAuditLogs,
  fetchSchemaMeta,
  fetchStaffRoles,
  fetchTicketInternalNotes,
  LookedUpUserRecord,
  lookupUserByUsername,
  revokeStaffRole,
  sendTicketMessage,
  setAccountStatusByAdmin,
  subscribeTicketMessages,
  updateAnnouncement,
  updateFeedbackStatus,
  updateSchemaMeta,
  updateTicketByStaff,
} from '../services/communityService';
import { isBootstrappedDeveloperEmail } from '../services/authService';
import { auth } from '../services/firebase';
import { formatFirestoreUserError } from '../services/firestoreErrors';

interface StaffPortalScreenProps {
  profile: PublicUserProfile | null;
  role: UserRole;
  onShowToast: (msg: string) => void;
}

type StaffTab = 'tickets' | 'announcements' | 'feedback' | 'users' | 'audit' | 'schema';

const ROLE_BADGE_META: Record<UserRole, { label: string; cls: string }> = {
  developer: {
    label: 'مطور',
    cls: 'bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800/60',
  },
  admin: {
    label: 'مسؤول',
    cls: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60',
  },
  moderator: {
    label: 'مشرف',
    cls: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/60',
  },
  student: {
    label: 'طالب',
    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

export const StaffPortalScreen: React.FC<StaffPortalScreenProps> = ({
  profile,
  role,
  onShowToast,
}) => {
  const isAdminOrDev = role === 'admin' || role === 'developer';
  const isDeveloper = role === 'developer';
  const isStaff = role !== 'student';
  const [isBootstrappedDev, setIsBootstrappedDev] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void isBootstrappedDeveloperEmail(auth.currentUser?.email).then((res) => {
      if (!cancelled) setIsBootstrappedDev(res);
    });
    return () => {
      cancelled = true;
    };
  }, [profile?.uid]);

  const [activeTab, setActiveTab] = useState<StaffTab>('tickets');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tickets + Notes
  const [ticketStatusFilter, setTicketStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketDoc | null>(null);
  const [ticketMessages, setTicketMessages] = useState<TicketMessageDoc[]>([]);
  const [internalNotes, setInternalNotes] = useState<TicketInternalNoteDoc[]>([]);
  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [editStatus, setEditStatus] = useState<TicketStatus>('open');
  const [editPriority, setEditPriority] = useState<TicketPriority>('normal');

  // Announcements
  const [announcements, setAnnouncements] = useState<AnnouncementDoc[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annType, setAnnType] = useState<AnnouncementType>('info');

  // Feedback Admin
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItemDoc[]>([]);

  // Users & Roles
  const [staffRoles, setStaffRoles] = useState<(StaffRoleDoc & { profile?: PublicUserProfile | null })[]>([]);
  const [allUsers, setAllUsers] = useState<DeveloperUserDirectoryEntry[]>([]);
  const [usersHitLimit, setUsersHitLimit] = useState(false);
  const [lookupInput, setLookupInput] = useState('');
  const [lookedUpUser, setLookedUpUser] = useState<LookedUpUserRecord | null>(null);
  const [assignRoleChoice, setAssignRoleChoice] = useState<'moderator' | 'admin' | 'developer'>('moderator');

  // Audit & Schema
  const [auditLogs, setAuditLogs] = useState<AuditLogDoc[]>([]);
  const [schemaMeta, setSchemaMeta] = useState<SchemaMetaDoc | null>(null);
  const [schemaVerInput, setSchemaVerInput] = useState(1);
  const [minAppVerInput, setMinAppVerInput] = useState('1.0.0');

  const hasActiveStaffAuth = Boolean(
    profile &&
      isStaff &&
      profile.accountStatus !== 'suspended' &&
      auth.currentUser &&
      auth.currentUser.emailVerified &&
      auth.currentUser.uid === profile.uid,
  );

  const loadTab = useCallback(async () => {
    if (!hasActiveStaffAuth || !profile) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      if (activeTab === 'tickets') {
        const list = await fetchAllTicketsForStaff(ticketStatusFilter);
        setTickets(list);
      } else if (activeTab === 'announcements' && isAdminOrDev) {
        setAnnouncements(await fetchAllAnnouncementsForAdmin());
      } else if (activeTab === 'feedback' && isAdminOrDev) {
        setFeedbackItems(await fetchAllFeedbackItemsForAdmin());
      } else if (activeTab === 'users' && isAdminOrDev) {
        if (isDeveloper) {
          const result = await fetchAllUsersForDeveloper();
          setAllUsers(result.users);
          setStaffRoles(result.staffRoles);
          setUsersHitLimit(result.hitLimit);
        } else {
          setStaffRoles(await fetchStaffRoles());
        }
      } else if (activeTab === 'audit' && isAdminOrDev) {
        setAuditLogs(await fetchAuditLogs());
      } else if (activeTab === 'schema' && isDeveloper) {
        const meta = await fetchSchemaMeta();
        setSchemaMeta(meta);
        if (meta) {
          setSchemaVerInput(meta.currentSchemaVersion);
          setMinAppVerInput(meta.minSupportedAppVersion);
        }
      }
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحميل البيانات حالياً.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, hasActiveStaffAuth, isAdminOrDev, isDeveloper, profile, ticketStatusFilter]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  useEffect(() => {
    if (!selectedTicket || !hasActiveStaffAuth) {
      setTicketMessages([]);
      setInternalNotes([]);
      return;
    }
    setEditStatus(selectedTicket.status);
    setEditPriority(selectedTicket.priority);
    const unsub = subscribeTicketMessages(
      selectedTicket.id,
      (msgs) => setTicketMessages(msgs),
      (err) => setErrorMsg(err),
    );
    fetchTicketInternalNotes(selectedTicket.id)
      .then((notes) => setInternalNotes(notes))
      .catch(() => {});
    return () => unsub();
  }, [selectedTicket?.id, hasActiveStaffAuth]);

  if (!profile || !isStaff || profile.accountStatus === 'suspended') {
    return (
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
        <h1 className="text-xl font-black text-slate-900 dark:text-white">وصول مقيّد</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          هذه الصفحة مخصصة لمشرفي الدعم وإدارة منصة مراجعاتي فقط.
        </p>
      </section>
    );
  }

  const staffRoleStrict = role as 'moderator' | 'admin' | 'developer';

  const tabs: { key: StaffTab; label: string; icon: React.ComponentType<{ className?: string }>; visible: boolean }[] = [
    { key: 'tickets', label: 'تذاكر الدعم والملاحظات', icon: MessageSquare, visible: true },
    { key: 'announcements', label: 'إدارة الإعلانات', icon: Megaphone, visible: isAdminOrDev },
    { key: 'feedback', label: 'إدارة الاقتراحات', icon: Lightbulb, visible: isAdminOrDev },
    { key: 'users', label: 'المستخدمون والصلاحيات', icon: UserCog, visible: isAdminOrDev },
    { key: 'audit', label: 'سجل التدقيق', icon: ClipboardList, visible: isAdminOrDev },
    { key: 'schema', label: 'بنية النظام', icon: Database, visible: isDeveloper },
  ];

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
              لوحة العمل الداخلية · الرتبة الحالية: {role}
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">بوابة الإشراف والإدارة</h1>
            {role === 'moderator' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                صلاحية المشرف مخصصة لمعالجة تذاكر الدعم والرد عليها وكتابة الملاحظات الداخلية للفريق.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs
            .filter((t) => t.visible)
            .map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.key);
                    setSelectedTicket(null);
                    setErrorMsg(null);
                  }}
                  className={`px-3.5 py-2 rounded-2xl border text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Tickets Tab (Moderator, Admin, Developer) */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            {!selectedTicket ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    قائمة التذاكر ({tickets.length})
                  </div>
                  <select
                    value={ticketStatusFilter}
                    onChange={(e) => setTicketStatusFilter(e.target.value as TicketStatus | 'all')}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="open">مفتوحة</option>
                    <option value="in_progress">قيد المراجعة</option>
                    <option value="resolved">تم الحل</option>
                    <option value="closed">مغلقة</option>
                  </select>
                </div>

                {loading ? (
                  <div className="p-6 text-center text-xs font-bold text-slate-500">جارٍ التحميل...</div>
                ) : tickets.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-xs font-bold text-slate-500">
                    لا توجد تذاكر ضمن هذا الفلتر.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tickets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTicket(t)}
                        className="w-full text-right rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-black text-sm text-slate-900 dark:text-white truncate">{t.title}</div>
                          <div className="text-xs font-bold text-slate-500">
                            @{t.authorUsername} · {t.category} · أولوية: {t.priority}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200">
                          {t.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="text-xs font-black text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  → العودة لقائمة التذاكر
                </button>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">{selectedTicket.title}</h2>
                      <div className="text-xs font-bold text-slate-500">صاحب التذكرة: @{selectedTicket.authorUsername}</div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 whitespace-pre-line">
                    {selectedTicket.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as TicketStatus)}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                    >
                      <option value="open">مفتوحة (open)</option>
                      <option value="in_progress">قيد المراجعة (in_progress)</option>
                      <option value="resolved">تم الحل (resolved)</option>
                      <option value="closed">مغلقة (closed)</option>
                    </select>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as TicketPriority)}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                    >
                      <option value="low">منخفضة</option>
                      <option value="normal">عادية</option>
                      <option value="high">عاجلة</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateTicketByStaff({
                            ticketId: selectedTicket.id,
                            status: editStatus,
                            priority: editPriority,
                            assignedToUid: profile.uid,
                            actorUid: profile.uid,
                            actorRole: staffRoleStrict,
                          });
                          setSelectedTicket((prev) =>
                            prev ? { ...prev, status: editStatus, priority: editPriority, assignedToUid: profile.uid } : null,
                          );
                          onShowToast('تم تحديث حالة التذكرة وتسجيل العملية.');
                          void loadTab();
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحديث التذكرة.'));
                        }
                      }}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
                    >
                      حفظ الحالة وتعيين التذكرة لي
                    </button>
                  </div>
                </div>

                {/* Public Replies + Private Staff Internal Notes */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="text-xs font-black text-slate-800 dark:text-slate-100">الردود الظاهرة للطالب</div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {ticketMessages.map((m) => (
                        <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1">
                          <div className="font-black text-emerald-700 dark:text-emerald-400">
                            @{m.senderUsername} ({m.senderRole})
                          </div>
                          <div>{m.body}</div>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!replyText.trim()) return;
                        try {
                          await sendTicketMessage({
                            ticketId: selectedTicket.id,
                            senderUid: profile.uid,
                            senderRole: role,
                            senderUsername: profile.username,
                            body: replyText,
                          });
                          setReplyText('');
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر إرسال الرد.'));
                        }
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="اكتب رداً رسمياً للطالب..."
                        className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال</span>
                      </button>
                    </form>
                  </div>

                  <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
                    <div className="text-xs font-black text-amber-900 dark:text-amber-200">
                      الملاحظات الداخلية (للفريق فقط — محجوبة عن الطالب)
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {internalNotes.map((n) => (
                        <div key={n.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-amber-800/70 text-xs space-y-1">
                          <div className="font-black text-amber-800 dark:text-amber-300">@{n.authorUsername}</div>
                          <div>{n.body}</div>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!noteText.trim()) return;
                        try {
                          await addTicketInternalNote({
                            ticketId: selectedTicket.id,
                            authorUid: profile.uid,
                            authorUsername: profile.username,
                            body: noteText,
                          });
                          setNoteText('');
                          setInternalNotes(await fetchTicketInternalNotes(selectedTicket.id));
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر حفظ الملاحظة.'));
                        }
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="أضف ملاحظة داخلية للفريق..."
                        className="flex-1 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer"
                      >
                        حفظ
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Announcements Admin */}
        {activeTab === 'announcements' && isAdminOrDev && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createAnnouncement({
                    title: annTitle,
                    body: annBody,
                    type: annType,
                    active: true,
                    actorUid: profile.uid,
                    actorRole: role as 'admin' | 'developer',
                  });
                  setAnnTitle('');
                  setAnnBody('');
                  onShowToast('تم نشر الإعلان بنجاح.');
                  void loadTab();
                } catch (err) {
                  setErrorMsg(formatFirestoreUserError(err, 'تعذّر نشر الإعلان.'));
                }
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3"
            >
              <div className="text-sm font-black">نشر إعلان جديد</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="عنوان الإعلان"
                  className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                />
                <select
                  value={annType}
                  onChange={(e) => setAnnType(e.target.value as AnnouncementType)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                >
                  <option value="info">إعلان عام</option>
                  <option value="update">تحديث جديد</option>
                  <option value="warning">تنبيه مهم</option>
                </select>
              </div>
              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={3}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="نص الإعلان..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
              >
                نشر وتفعيل الإعلان
              </button>
            </form>

            <div className="space-y-2.5">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-black text-sm">{ann.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{ann.body}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateAnnouncement({
                            announcement: ann,
                            active: !ann.active,
                            actorUid: profile.uid,
                            actorRole: role as 'admin' | 'developer',
                          });
                          void loadTab();
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحديث حالة الإعلان.'));
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                        ann.active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {ann.active ? 'مفعّل' : 'معطّل'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteAnnouncement({
                            announcementId: ann.id,
                            actorUid: profile.uid,
                            actorRole: role as 'admin' | 'developer',
                          });
                          void loadTab();
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر حذف الإعلان.'));
                        }
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Feedback Admin */}
        {activeTab === 'feedback' && isAdminOrDev && (
          <div className="space-y-3">
            {feedbackItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-black text-sm">{item.title}</div>
                  <div className="text-xs text-slate-500">
                    @{item.authorUsername} · {item.category}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{item.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={item.status}
                    onChange={async (e) => {
                      try {
                        await updateFeedbackStatus({
                          itemId: item.id,
                          status: e.target.value as FeedbackStatus,
                          actorUid: profile.uid,
                          actorRole: role as 'admin' | 'developer',
                        });
                        onShowToast('تم تحديث حالة الاقتراح.');
                        void loadTab();
                      } catch (err) {
                        setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحديث حالة الاقتراح.'));
                      }
                    }}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    <option value="under_review">قيد المراجعة</option>
                    <option value="planned">مخطط</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="done">منجز</option>
                    <option value="declined">مؤجل</option>
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteFeedbackItem({
                          itemId: item.id,
                          actorUid: profile.uid,
                          actorRole: role as 'admin' | 'developer',
                        });
                        void loadTab();
                      } catch (err) {
                        setErrorMsg(formatFirestoreUserError(err, 'تعذّر حذف الاقتراح.'));
                      }
                    }}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Users & RBAC Roles */}
        {activeTab === 'users' && isAdminOrDev && (
          <div className="space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErrorMsg(null);
                try {
                  const res = await lookupUserByUsername(lookupInput);
                  if (!res) {
                    setLookedUpUser(null);
                    setErrorMsg('لم يتم العثور على مستخدم بهذا المعرّف.');
                  } else {
                    setLookedUpUser(res);
                    setAssignRoleChoice(
                      res.role === 'student' ? 'moderator' : (res.role as 'moderator' | 'admin' | 'developer'),
                    );
                  }
                } catch (err) {
                  setErrorMsg(formatFirestoreUserError(err, 'تعذّر البحث عن المستخدم.'));
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                dir="ltr"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="أدخل username للبحث (مثال: ahmed_1)"
                className="flex-1 min-w-[200px] rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-bold"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>بحث عن حساب</span>
              </button>
            </form>

            {lookedUpUser && (
              <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-black text-base">
                      {lookedUpUser.profile.displayName} (@{lookedUpUser.profile.username})
                    </div>
                    <div className="text-xs text-slate-500" dir="ltr">
                      {lookedUpUser.privateIdentity?.email || 'No email'} · UID: {lookedUpUser.profile.uid}
                    </div>
                  </div>
                  <div className="text-xs font-black">
                    الرتبة: {lookedUpUser.role} · الحالة: {lookedUpUser.profile.accountStatus}
                  </div>
                </div>

                {lookedUpUser.profile.uid !== profile.uid && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-indigo-200/70 dark:border-indigo-800/70">
                    <select
                      value={assignRoleChoice}
                      onChange={(e) => setAssignRoleChoice(e.target.value as 'moderator' | 'admin' | 'developer')}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold"
                    >
                      <option value="moderator">مشرف (moderator)</option>
                      {isDeveloper && <option value="admin">مسؤول (admin)</option>}
                      {isDeveloper && <option value="developer">مطور (developer)</option>}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await assignStaffRole({
                            targetUid: lookedUpUser.profile.uid,
                            newRole: assignRoleChoice,
                            actorUid: profile.uid,
                            actorRole: role as 'admin' | 'developer',
                            hasExistingRoleDoc: lookedUpUser.hasRoleDoc,
                          });
                          onShowToast('تم تحديث الصلاحية بنجاح.');
                          const updated = await lookupUserByUsername(lookedUpUser.profile.username);
                          setLookedUpUser(updated);
                          void loadTab();
                        } catch (err) {
                          setErrorMsg(formatFirestoreUserError(err, 'تعذّر تعيين الرتبة.'));
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                    >
                      منح / تحديث الرتبة
                    </button>

                    {lookedUpUser.hasRoleDoc && (isDeveloper || lookedUpUser.role === 'moderator') && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await revokeStaffRole({
                              targetUid: lookedUpUser.profile.uid,
                              actorUid: profile.uid,
                              actorRole: role as 'admin' | 'developer',
                            });
                            onShowToast('تم سحب الرتبة وإرجاع الحساب لطالب.');
                            const updated = await lookupUserByUsername(lookedUpUser.profile.username);
                            setLookedUpUser(updated);
                            void loadTab();
                          } catch (err) {
                            setErrorMsg(formatFirestoreUserError(err, 'تعذّر سحب الرتبة.'));
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-100 text-rose-700 text-xs font-black cursor-pointer"
                      >
                        سحب الصلاحية (إعادة لطالب)
                      </button>
                    )}

                    {(isBootstrappedDev || (isDeveloper && lookedUpUser.role !== 'developer') || (lookedUpUser.role !== 'admin' && lookedUpUser.role !== 'developer')) && (
                      <button
                        type="button"
                        onClick={async () => {
                          const nextStatus = lookedUpUser.profile.accountStatus === 'active' ? 'suspended' : 'active';
                          try {
                            await setAccountStatusByAdmin({
                              targetUid: lookedUpUser.profile.uid,
                              accountStatus: nextStatus,
                              actorUid: profile.uid,
                              actorRole: role as 'admin' | 'developer',
                              targetRole: lookedUpUser.role,
                            });
                            onShowToast(
                              nextStatus === 'suspended'
                                ? lookedUpUser.hasRoleDoc
                                  ? 'تم تقييد الحساب وسحب الرتبة وحظر إعادة التسجيل.'
                                  : 'تم تقييد الحساب وحظر إعادة التسجيل.'
                                : 'تم إعادة تفعيل الحساب.',
                            );
                            const updated = await lookupUserByUsername(lookedUpUser.profile.username);
                            setLookedUpUser(updated);
                            void loadTab();
                          } catch (err) {
                            setErrorMsg(formatFirestoreUserError(err, 'تعذّر تغيير حالة الحساب.'));
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-black cursor-pointer"
                      >
                        {lookedUpUser.profile.accountStatus === 'active'
                          ? lookedUpUser.hasRoleDoc
                            ? 'تقييد الحساب وسحب الرتبة'
                            : 'تقييد الحساب'
                          : 'إلغاء التقييد'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {isDeveloper ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-300">
                    جميع المستخدمين المسجّلين ({allUsers.length}) · مرتبون أبجديًا مع أولوية الإدارة
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void loadTab()}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>تحديث القائمة</span>
                  </button>
                </div>

                {usersHitLimit && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                    يُعرض أول 100 حساب مسجّل. للوصول إلى أي حساب آخر استخدم البحث بالمعرّف أعلاه.
                  </div>
                )}

                {loading && allUsers.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs font-bold text-slate-500">
                    جارٍ تحميل المستخدمين...
                  </div>
                ) : (
                  (() => {
                    const q = lookupInput.trim().toLowerCase();
                    const filtered = q
                      ? allUsers.filter(
                          (entry) =>
                            entry.profile.displayName.toLowerCase().includes(q) ||
                            entry.profile.username.toLowerCase().includes(q) ||
                            entry.profile.normalizedUsername.includes(q),
                        )
                      : allUsers;

                    if (filtered.length === 0) {
                      return (
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs font-bold text-slate-500">
                          {q ? 'لا توجد نتائج مطابقة ضمن القائمة المحمّلة. اضغط «بحث عن حساب» للبحث الدقيق.' : 'لا يوجد مستخدمون مسجّلون بعد.'}
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2 max-h-[520px] overflow-y-auto pl-1">
                        {filtered.map((entry) => {
                          const badge = ROLE_BADGE_META[entry.role];
                          const isSelected = lookedUpUser?.profile.uid === entry.profile.uid;
                          const isSuspended = entry.profile.accountStatus === 'suspended';
                          return (
                            <button
                              key={entry.profile.uid}
                              type="button"
                              onClick={async () => {
                                setErrorMsg(null);
                                try {
                                  const res = await lookupUserByUsername(entry.profile.username);
                                  if (res) {
                                    setLookedUpUser(res);
                                    setAssignRoleChoice(
                                      res.role === 'student'
                                        ? 'moderator'
                                        : (res.role as 'moderator' | 'admin' | 'developer'),
                                    );
                                  }
                                } catch (err) {
                                  setErrorMsg(formatFirestoreUserError(err, 'تعذّر فتح بيانات المستخدم.'));
                                }
                              }}
                              className={`w-full text-right rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs transition cursor-pointer ${
                                isSelected
                                  ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-black text-slate-900 dark:text-slate-100 truncate">
                                  {entry.profile.displayName || entry.profile.username}
                                </div>
                                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
                                  @{entry.profile.username}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isSuspended && (
                                  <span className="px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 font-black">
                                    مقيّد
                                  </span>
                                )}
                                <span className={`px-2.5 py-1 rounded-lg border font-black ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-black text-slate-700 dark:text-slate-300">
                  أعضاء الفريق المعيّنون حالياً ({staffRoles.length})
                </div>
                {staffRoles.map((sr) => (
                  <div
                    key={sr.uid}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-black">
                        {sr.profile ? `${sr.profile.displayName} (@${sr.profile.username})` : sr.uid}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-black">
                      {sr.role}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Audit Logs */}
        {activeTab === 'audit' && isAdminOrDev && (
          <div className="space-y-2.5">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs font-bold text-slate-500">لا توجد سجلات بعد.</div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-black">
                    <span>{log.summary}</span>
                    <span className="text-slate-500">{log.actorRole}</span>
                  </div>
                  <div className="text-[11px] text-slate-500" dir="ltr">
                    {log.action} · {log.targetCollection}/{log.targetId}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Developer Schema Metadata */}
        {activeTab === 'schema' && isDeveloper && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-sm font-black">بيانات البنية السحابية (_meta/schema)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">إصدار المخطط الحالي</label>
                <input
                  type="number"
                  min={1}
                  value={schemaVerInput}
                  onChange={(e) => setSchemaVerInput(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">أقل إصدار مدعوم للتطبيق</label>
                <input
                  type="text"
                  value={minAppVerInput}
                  onChange={(e) => setMinAppVerInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await updateSchemaMeta({
                    currentSchemaVersion: schemaVerInput,
                    minSupportedAppVersion: minAppVerInput,
                    actorUid: profile.uid,
                  });
                  onShowToast('تم حفظ بيانات البنية السحابية.');
                } catch (err) {
                  setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحديث إعدادات البنية السحابية.'));
                }
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"
            >
              حفظ الإعدادات
            </button>
            {schemaMeta && (
              <div className="text-xs text-slate-500">
                القيمة المحفوظة: v{schemaMeta.currentSchemaVersion} · {schemaMeta.minSupportedAppVersion}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
